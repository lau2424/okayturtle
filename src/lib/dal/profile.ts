import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import type { Dictionary } from "../i18n/dictionary";
import type { CurrentUser } from "./auth";
import type { ProfileLabels, ProfileValues } from "@/components/ProfileForm";

export async function getProfile(user: CurrentUser): Promise<ProfileValues> {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  return {
    firstName: u?.firstName ?? "", ageRange: u?.ageRange ?? "", country: u?.country ?? "", examMonth: u?.examMonth ?? "",
    trainingCenter: u?.trainingCenter ?? "", referral: u?.referral ?? "", diveCount: u?.diveCount ?? "", goal: u?.goal ?? "",
    marketing: u?.marketingOptInAt != null,
  };
}

/** Vrai si l'écran de bienvenue n'a encore été ni rempli ni passé. */
export async function profilePending(userId: number): Promise<boolean> {
  const [u] = await db.select({ asked: schema.users.profileAskedAt }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  return !!u && u.asked === null;
}

export async function saveProfile(user: CurrentUser, input: Omit<ProfileValues, "marketing"> & { marketing: boolean }): Promise<void> {
  const [u] = await db.select({ optIn: schema.users.marketingOptInAt }).from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  const nul = (v: string) => (v === "" ? null : v);
  await db
    .update(schema.users)
    .set({
      firstName: nul(input.firstName), ageRange: nul(input.ageRange), country: nul(input.country), examMonth: nul(input.examMonth),
      trainingCenter: nul(input.trainingCenter), referral: nul(input.referral), diveCount: nul(input.diveCount), goal: nul(input.goal),
      // La date de l'accord est la preuve du consentement : conservée telle quelle s'il existait déjà.
      marketingOptInAt: input.marketing ? (u?.optIn ?? new Date()) : null,
      profileAskedAt: new Date(),
    })
    .where(eq(schema.users.id, user.id));
}

export async function skipProfile(user: CurrentUser): Promise<void> {
  await db.update(schema.users).set({ profileAskedAt: new Date() }).where(eq(schema.users.id, user.id));
}

export function profileLabels(t: Dictionary, mode: "welcome" | "account"): ProfileLabels {
  const p = t.profile;
  return {
    firstName: p.firstName, ageRange: p.ageRange, country: p.country, examMonth: p.examMonth, trainingCenter: p.trainingCenter,
    referral: p.referral, diveCount: p.diveCount, goal: p.goal, choose: p.choose, marketing: p.marketing, optional: p.optional,
    save: mode === "welcome" ? p.continue : t.account.save, skip: p.skip, error: t.errors.generic,
    referrals: p.referrals, goals: p.goals, dives: p.dives,
  };
}
