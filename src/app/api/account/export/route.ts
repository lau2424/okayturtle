import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal/auth";
import { rateLimit } from "@/lib/ratelimit";

// Export des données personnelles du compte connecté (droit d'accès et de portabilité).
// Seuls des identifiants publics sortent : aucun identifiant interne.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse(null, { status: 401 });
  if (!(await rateLimit(`export:${user.id}`, 5, 3600))) return new NextResponse(null, { status: 429 });

  const attempts = await db
    .select({
      id: schema.attempts.publicId, kind: schema.attempts.kind, locale: schema.attempts.locale, units: schema.attempts.units,
      startedAt: schema.attempts.startedAt, finishedAt: schema.attempts.finishedAt, questions: schema.attempts.size, correct: schema.attempts.correctCount,
    })
    .from(schema.attempts)
    .where(eq(schema.attempts.userId, user.id))
    .orderBy(desc(schema.attempts.startedAt));
  const orders = await db
    .select({
      id: schema.orders.publicId, tier: schema.orders.tier, kind: schema.orders.kind, status: schema.orders.status,
      amountCents: schema.orders.amountCents, currency: schema.orders.currency, createdAt: schema.orders.createdAt, paidAt: schema.orders.paidAt,
    })
    .from(schema.orders)
    .where(eq(schema.orders.userId, user.id));
  const access = await db
    .select({
      tier: schema.entitlements.tier, source: schema.entitlements.source, startsAt: schema.entitlements.startsAt, endsAt: schema.entitlements.endsAt,
      offeredBy: schema.diveCenters.name,
    })
    .from(schema.entitlements)
    .leftJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .leftJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(eq(schema.entitlements.userId, user.id));
  const reports = await db
    .select({ kind: schema.reports.kind, locale: schema.reports.locale, comment: schema.reports.comment, proposedText: schema.reports.proposedText, createdAt: schema.reports.createdAt })
    .from(schema.reports)
    .where(eq(schema.reports.userId, user.id));

  // Fiche du centre géré par ce compte, s'il y en a un.
  const [center] = await db
    .select({
      name: schema.diveCenters.name, country: schema.diveCenters.country, vatNumber: schema.diveCenters.vatNumber, website: schema.diveCenters.website,
      emailLanguage: schema.diveCenters.emailLocale, status: schema.diveCenters.status, statusReason: schema.diveCenters.reviewNote,
      createdAt: schema.diveCenters.createdAt,
    })
    .from(schema.diveCenters)
    .where(eq(schema.diveCenters.managerUserId, user.id));
  // Centres qui m'ont offert un accès, et accord de partage de progression avec chacun.
  const centers = await db
    .select({ center: schema.diveCenters.name, since: schema.centerStudents.createdAt, progressSharedSince: schema.centerStudents.shareConsentAt, progressSharingStoppedAt: schema.centerStudents.shareRevokedAt })
    .from(schema.centerStudents)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerStudents.centerId))
    .where(eq(schema.centerStudents.userId, user.id));
  const [me] = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  const profile = {
    firstName: me?.firstName ?? null, ageRange: me?.ageRange ?? null, country: me?.country ?? null, examMonth: me?.examMonth ?? null,
    trainingCenter: me?.trainingCenter ?? null, howYouFoundUs: me?.referral ?? null, diveCount: me?.diveCount ?? null, goal: me?.goal ?? null,
    marketingEmailsAcceptedAt: me?.marketingOptInAt ?? null,
  };
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), account: { email: user.email, language: user.locale, units: user.units }, profile, access, orders, sessions: attempts, reports, diveCenter: center ?? null, offeredByCenters: centers }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="okay-turtle-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
