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

/**
 * Questions gratuites restantes. Le quota porte sur les questions auxquelles le candidat a répondu,
 * et il est partagé entre les comptes dont l'adresse canonique est la même (alias).
 */
export async function freeAnswered(userId: number): Promise<number> {
  const rows = await db.execute<{ n: number }>(sql`
    select count(*)::int as n
    from attempt_questions aq
    join attempts a on a.id = aq.attempt_id
    join users u on u.id = a.user_id
    where aq.answer_choice_id is not null
      and u.email_canonical = (select email_canonical from users where id = ${userId})
  `);
  return Number(rows[0]?.n ?? 0);
}

export async function freeRemaining(userId: number): Promise<number> {
  return Math.max(0, freeQuota() - (await freeAnswered(userId)));
}
