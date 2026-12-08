import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { hashToken, newPublicId, newSecretToken } from "../ids";
import {
  ADMIN_SESSION_HOURS,
  MAGIC_LINK_MINUTES,
  SESSION_COOKIE,
  SESSION_DAYS,
  adminEmails,
  appUrl,
  isProd,
} from "../config";
import { rateLimit } from "../ratelimit";
import { sendMagicLinkEmail } from "../email";
import { audit } from "../audit";
import type { Locale } from "../i18n/config";

export type CurrentUser = {
  id: number; // interne, ne jamais transmettre à un composant client
  publicId: string;
  email: string;
  role: "candidate" | "admin";
  locale: string;
  units: "metric" | "imperial";
  levelId: number | null;
};

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Demande de lien magique. Ne révèle jamais si l'adresse a un compte :
 * la fonction ne retourne que « ok » ou « limité ».
 */
export async function requestMagicLink(rawEmail: string, locale: Locale): Promise<"ok" | "limited"> {
  const email = normalizeEmail(rawEmail);
  const ip = await clientIp();
  const okIp = await rateLimit(`login:ip:${ip}`, 10, 600);
  const okEmail = await rateLimit(`login:email:${hashToken(email)}`, 3, 600);
  if (!okIp) return "limited";
  // Limite par adresse : on répond « ok » sans envoyer, pour ne rien révéler.
  if (!okEmail) return "ok";

  let [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!user) {
    [user] = await db
      .insert(schema.users)
      .values({ publicId: newPublicId(), email, locale })
      .onConflictDoNothing()
      .returning();
    if (!user) [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  }
  if (!user || user.blocked) return "ok";

  // Un seul lien valide à la fois : les anciens sont invalidés.
  await db
    .update(schema.magicTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(schema.magicTokens.userId, user.id), isNull(schema.magicTokens.usedAt)));

  const token = newSecretToken();
  const tokenHash = hashToken(token);
  await db.insert(schema.magicTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + MAGIC_LINK_MINUTES * 60_000),
  });

  const url = `${appUrl()}/${locale}/login/verify?token=${token}`;
  try {
    await sendMagicLinkEmail(email, url, locale, `magic-link/${tokenHash.slice(0, 32)}`);
  } catch {
    // Même réponse en cas d'échec d'envoi.
  }
  return "ok";
}

/** Consomme un lien magique (usage unique) et ouvre la seule session active du compte. */
export async function consumeMagicLink(token: string): Promise<boolean> {
  const ip = await clientIp();
  if (!(await rateLimit(`verify:ip:${ip}`, 20, 600))) return false;

  const [row] = await db
    .update(schema.magicTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(schema.magicTokens.tokenHash, hashToken(token)),
        isNull(schema.magicTokens.usedAt),
        gt(schema.magicTokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: schema.magicTokens.userId });
  if (!row) return false;

  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, row.userId)).limit(1);
  if (!user || user.blocked) return false;

  const role = adminEmails().includes(user.email) ? "admin" : "candidate";
  if (role !== user.role) await db.update(schema.users).set({ role }).where(eq(schema.users.id, user.id));

  // Une session active à la fois.
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, user.id));

  const sessionToken = newSecretToken();
  const maxAgeSeconds = role === "admin" ? ADMIN_SESSION_HOURS * 3600 : SESSION_DAYS * 86400;
  await db.insert(schema.sessions).values({
    userId: user.id,
    tokenHash: hashToken(sessionToken),
    expiresAt: new Date(Date.now() + maxAgeSeconds * 1000),
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });

  if (role === "admin") await audit(user.id, "admin.login", `ip:${ip}`);
  return true;
}

/** Session courante, mémorisée pour la durée de la requête. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: schema.users.id,
      publicId: schema.users.publicId,
      email: schema.users.email,
      role: schema.users.role,
      locale: schema.users.locale,
      units: schema.users.units,
      levelId: schema.users.levelId,
      blocked: schema.users.blocked,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.tokenHash, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);

  if (!row || row.blocked) return null;
  return {
    id: row.id,
    publicId: row.publicId,
    email: row.email,
    role: row.role === "admin" ? "admin" : "candidate",
    locale: row.locale,
    units: row.units === "imperial" ? "imperial" : "metric",
    levelId: row.levelId,
  };
});

export async function requireUser(locale: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return user;
}

/** Les routes d'administration répondent 404 à tout non-administrateur. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") notFound();
  return user;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}

export async function purgeExpiredAuth(): Promise<void> {
  await db.execute(sql`delete from sessions where expires_at < now()`);
  await db.execute(sql`delete from magic_tokens where expires_at < now() - interval '1 day'`);
}
