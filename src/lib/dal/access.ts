import "server-only";
import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { freeQuota } from "../config";
import type { Tier } from "./catalog";

export type Access = { tier: Tier | null; endsAt: Date | null };

/** Droit d'accès payant en cours. Le palier moniteur l'emporte sur le palier Divemaster. */
export async function getAccess(userId: number): Promise<Access> {
  const now = new Date();
  const rows = await db
    .select({ tier: schema.entitlements.tier, endsAt: schema.entitlements.endsAt })
    .from(schema.entitlements)
    .where(
      and(eq(schema.entitlements.userId, userId), lte(schema.entitlements.startsAt, now), gt(schema.entitlements.endsAt, now)),
    )
    .orderBy(desc(schema.entitlements.endsAt));
  const instructor = rows.find((r) => r.tier === "instructor");
  const best = instructor ?? rows[0];
  if (!best) return { tier: null, endsAt: null };
  return { tier: best.tier as Tier, endsAt: best.endsAt };
}

export function covers(access: Access, levelTier: Tier): boolean {
  if (!access.tier) return false;
  return access.tier === "instructor" || access.tier === levelTier;
}

/** Questions gratuites restantes : le quota porte sur les questions servies, pas seulement répondues. */
export async function freeRemaining(userId: number): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.attemptQuestions)
    .innerJoin(schema.attempts, eq(schema.attempts.id, schema.attemptQuestions.attemptId))
    .where(eq(schema.attempts.userId, userId));
  return Math.max(0, freeQuota() - (row?.n ?? 0));
}
