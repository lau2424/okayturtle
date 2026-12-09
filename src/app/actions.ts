"use server";

// Chaque action est un point d'entrée public : validation par schéma,
// puis authentification, puis autorisation dans la couche d'accès aux données.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { eq, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { isLocale, locales } from "@/lib/i18n/config";
import { consumeMagicLink, getCurrentUser, logout, requestMagicLink } from "@/lib/dal/auth";
import { setUserLevel } from "@/lib/dal/catalog";
import { finishAttempt, startExam, startPractice, submitAnswer, type AnswerResult } from "@/lib/dal/attempts";
import { createReport } from "@/lib/dal/reports";
import { createCheckout } from "@/lib/dal/billing";
import { profilePending, saveProfile } from "@/lib/dal/profile";
import { AGE_RANGES, COUNTRIES, DIVE_COUNTS, GOALS, REFERRALS } from "@/lib/profile";
import { SESSION_COOKIE, canonicalEmail, isAllowedSessionSize, isProd } from "@/lib/config";
import { hashToken } from "@/lib/ids";
import { managesOpenCenter } from "@/lib/dal/centers";
import { NEXT_COOKIE, nextTargetPath, parseNextTarget } from "@/lib/next-cookie";

const LEVEL_COOKIE = "ot_level";
const localeSchema = z.enum(locales);
const publicIdSchema = z.string().regex(/^[A-Za-z0-9_-]{16,32}$/);

function lang(formData: FormData): string {
  const parsed = localeSchema.safeParse(formData.get("lang"));
  return parsed.success ? parsed.data : "en";
}

export type FormState = { error?: string } | null;

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const email = z.email().max(254).safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { error: "invalid" };
  const result = await requestMagicLink(email.data, isLocale(locale) ? locale : "en");
  if (result === "limited") return { error: "limited" };
  redirect(`/${locale}/login/sent`);
}

export async function verifyAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const token = z.string().min(20).max(100).safeParse(formData.get("token"));
  if (!token.success || !(await consumeMagicLink(token.data))) redirect(`/${locale}/login?e=invalid`);

  // Applique le niveau choisi avant la connexion, s'il y en a un.
  const jar = await cookies();
  const pending = publicIdSchema.safeParse(jar.get(LEVEL_COOKIE)?.value);
  const user = await getCurrentUser();
  if (user) {
    if (pending.success) await setUserLevel(user, pending.data);
    if (isLocale(locale)) await db.update(schema.users).set({ locale }).where(eq(schema.users.id, user.id));
  }
  jar.delete(LEVEL_COOKIE);
  const next = parseNextTarget(jar.get(NEXT_COOKIE)?.value);
  jar.delete(NEXT_COOKIE);
  if (user?.role === "admin") redirect("/admin");
  // Visiteur venu de la page des centres, ou gérant qui ne s'entraîne pas lui-même : espace centre.
  // (user est lu avant l'application du niveau en attente : un niveau tout juste choisi compte aussi.)
  const noLevel = !user?.levelId && !pending.success;
  if (user && next) redirect(nextTargetPath(next, locale));
  if (user && noLevel && (await managesOpenCenter(user.id))) redirect(`/${locale}/center`);
  // Première connexion : écran de bienvenue facultatif, proposé une seule fois.
  redirect(user && (await profilePending(user.id)) ? `/${locale}/welcome` : `/${locale}/dashboard`);
}

export async function logoutAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  await logout();
  redirect(`/${locale}`);
}

export async function chooseLevelAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const level = publicIdSchema.safeParse(formData.get("level"));
  if (!level.success) redirect(`/${locale}/start`);
  const user = await getCurrentUser();
  if (user) {
    await setUserLevel(user, level.data);
    redirect(`/${locale}/dashboard`);
  }
  const jar = await cookies();
  jar.set(LEVEL_COOKIE, level.data, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 3600 });
  redirect(`/${locale}/login`);
}

export async function startPracticeAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const input = z
    .object({
      size: z.coerce.number().int().refine(isAllowedSessionSize),
      domain: z.string().regex(/^[a-z]{0,20}$/),
      mistakes: z.boolean(),
      block: z.enum(["theory", "standards"]),
    })
    .safeParse({
      size: formData.get("size") ?? 20,
      domain: String(formData.get("domain") ?? ""),
      mistakes: formData.get("mistakes") === "1",
      block: formData.get("block") ?? "theory",
    });
  if (!input.success) redirect(`/${locale}/practice?e=empty`);
  const result = await startPractice(user, {
    size: input.data.size,
    domainCode: input.data.domain || null,
    mistakes: input.data.mistakes,
    block: input.data.block,
    locale,
  });
  if (!result.ok) redirect(result.reason === "no-level" ? `/${locale}/start` : `/${locale}/practice?e=${result.reason}`);
  redirect(`/${locale}/attempt/${result.publicId}`);
}

export async function startExamAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const result = await startExam(user, locale);
  if (!result.ok) redirect(result.reason === "no-level" ? `/${locale}/start` : `/${locale}/exam?e=${result.reason}`);
  redirect(`/${locale}/attempt/${result.publicId}`);
}

const answerSchema = z.object({
  attemptId: publicIdSchema,
  position: z.number().int().min(1).max(500),
  choiceId: publicIdSchema,
  locale: localeSchema,
});

export async function answerAction(raw: unknown): Promise<AnswerResult> {
  const input = answerSchema.safeParse(raw);
  if (!input.success) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "not-found" };
  return submitAnswer(user, {
    attemptPublicId: input.data.attemptId,
    position: input.data.position,
    choicePublicId: input.data.choiceId,
    locale: input.data.locale,
  });
}

export async function finishAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const attempt = publicIdSchema.safeParse(formData.get("attempt"));
  if (!attempt.success || !(await finishAttempt(user, attempt.data))) redirect(`/${locale}/dashboard`);
  redirect(`/${locale}/attempt/${attempt.data}/result`);
}

const reportSchema = z.object({
  questionId: publicIdSchema,
  kind: z.enum(["content", "translation"]),
  comment: z.string().max(1000),
  proposedText: z.string().max(2000),
  locale: localeSchema,
});

export async function reportAction(raw: unknown): Promise<"ok" | "limited" | "invalid"> {
  const input = reportSchema.safeParse(raw);
  if (!input.success) return "invalid";
  const user = await getCurrentUser();
  if (!user) return "invalid";
  return createReport(user, {
    questionPublicId: input.data.questionId,
    kind: input.data.kind,
    comment: input.data.comment,
    proposedText: input.data.proposedText,
    locale: input.data.locale,
  });
}

export async function checkoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  // Le navigateur n'envoie que le palier. Le prix est choisi côté serveur.
  const tier = z.enum(["divemaster", "instructor"]).safeParse(formData.get("tier"));
  if (!tier.success) return { error: "generic" };
  if (formData.get("waiver") !== "on") return { error: "waiver" };
  const result = await createCheckout(user, tier.data, locale);
  if (!result.ok) {
    if (result.reason === "covered") return { error: "covered" };
    return { error: result.reason === "off" || result.reason === "no-price" ? "off" : "generic" };
  }
  redirect(result.url);
}

export async function updateAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const input = z
    .object({ locale: localeSchema, units: z.enum(["metric", "imperial"]) })
    .safeParse({ locale: formData.get("locale"), units: formData.get("units") });
  if (!input.success) return { error: "generic" };
  await db
    .update(schema.users)
    .set({ locale: input.data.locale, units: input.data.units, unitsSet: true })
    .where(eq(schema.users.id, user.id));
  redirect(`/${input.data.locale}/account?saved=1`);
}

const optional = <T extends readonly [string, ...string[]]>(values: T) => z.union([z.literal(""), z.enum(values)]);
const profileSchema = z.object({
  firstName: z.string().trim().max(60).regex(/^[^<>\n\r]*$/),
  ageRange: optional(AGE_RANGES),
  country: z.string().refine((c) => c === "" || COUNTRIES.includes(c)),
  examMonth: z.union([z.literal(""), z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/)]),
  trainingCenter: z.string().trim().max(120).regex(/^[^<>\n\r]*$/),
  referral: optional(REFERRALS),
  diveCount: optional(DIVE_COUNTS),
  goal: optional(GOALS),
});

export async function saveProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const field = (name: string) => String(formData.get(name) ?? "");
  const input = profileSchema.safeParse({
    firstName: field("firstName"), ageRange: field("ageRange"), country: field("country"), examMonth: field("examMonth"),
    trainingCenter: field("trainingCenter"), referral: field("referral"), diveCount: field("diveCount"), goal: field("goal"),
  });
  if (!input.success) return { error: "generic" };
  await saveProfile(user, { ...input.data, marketing: formData.get("marketing") === "on" });
  redirect(formData.get("mode") === "account" ? `/${locale}/account?saved=1` : `/${locale}/dashboard`);
}

export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (formData.get("confirm") !== "DELETE") return { error: "confirm" };
  if (user.role === "admin") return { error: "generic" };
  // Un gérant ferme d'abord son espace centre (règle 43 de docs/21).
  if (await managesOpenCenter(user.id)) return { error: "center" };
  // Les commandes sont conservées sans lien nominatif : obligation comptable (durée à fixer, question ouverte n° 36).
  // Les réponses sont conservées sous forme anonyme : elles restent attachées à une ligne sans adresse,
  // sans langue ni niveau, et servent uniquement aux statistiques par question.
  await db.transaction(async (tx) => {
    await tx.delete(schema.entitlements).where(eq(schema.entitlements.userId, user.id));
    const anonymous = `deleted-${user.publicId}@invalid`;
    await tx.delete(schema.sessions).where(eq(schema.sessions.userId, user.id));
    await tx.delete(schema.magicTokens).where(eq(schema.magicTokens.userId, user.id));
    await tx.delete(schema.reports).where(eq(schema.reports.userId, user.id));
    // Centres : le lien et l'accord de partage disparaissent ; l'adresse des invitations activées est masquée,
    // le centre garde seulement la trace d'une unité utilisée.
    await tx.delete(schema.centerStudents).where(eq(schema.centerStudents.userId, user.id));
    // Toutes les invitations envoyées à cette adresse exacte (règles 16 et 33), pas seulement celles activées.
    // Une invitation encore en attente est annulée : sa place revient au centre.
    await tx
      .update(schema.centerInvitations)
      .set({ email: anonymous, emailCanonical: anonymous, status: sql`case when ${schema.centerInvitations.status} = 'pending' then 'cancelled' else ${schema.centerInvitations.status} end` })
      .where(or(eq(schema.centerInvitations.userId, user.id), eq(schema.centerInvitations.email, user.email)));
    await tx
      .update(schema.users)
      // L'adresse canonique est conservée sous forme hachée : elle empêche de rejouer l'essai gratuit
      // en supprimant puis en recréant le compte, sans permettre de retrouver l'adresse.
      .set({
        email: anonymous, emailCanonical: `deleted:${hashToken(canonicalEmail(user.email))}`, blocked: true, levelId: null, locale: "en",
        firstName: null, ageRange: null, country: null, examMonth: null, trainingCenter: null, referral: null, diveCount: null, goal: null,
        marketingOptInAt: null,
      })
      .where(eq(schema.users.id, user.id));
  });
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect(`/${locale}`);
}
