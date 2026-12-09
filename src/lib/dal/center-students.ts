import "server-only";
import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { ACCESS_DAYS, appUrl } from "../config";
import { audit } from "../audit";
import { sendAccessExtendedEmail } from "../email";
import { effectiveStart, type AccessTier } from "../access-window";
import { getCenterStock, lockCenter, takeUnit } from "./center-stock";
import { openEntitlement } from "./entitlements";

// Élèves d'un centre, prolongation, et vue de l'élève sur ses centres (étape 4 de docs/21, règles 27 à 33).
// Aucune fonction de ce fichier ne lit la session : les actions passent l'identité du compte connecté.

const shareActive = (consentAt: Date | null, revokedAt: Date | null) => consentAt !== null && revokedAt === null;

export type CenterStudentRow = {
  userPublicId: string;
  email: string;
  since: Date; // première activation d'une invitation de ce centre
  sharing: boolean;
  offeredEndsAt: Date | null; // fin du dernier accès offert par ce centre
  offeredTier: AccessTier | null;
  unitsUsed: number; // unités de ce centre utilisées pour cet élève (activations et prolongations)
  extendable: boolean; // compte toujours actif (règle 27)
};

/** Élèves qui ont activé une invitation du centre (écran C7). Sans accord, rien sur leur progression (règle 32). */
export async function listCenterStudents(centerId: number): Promise<CenterStudentRow[]> {
  const rows = await db
    .select({
      userId: schema.users.id, publicId: schema.users.publicId, email: schema.users.email, blocked: schema.users.blocked,
      since: schema.centerStudents.createdAt, consentAt: schema.centerStudents.shareConsentAt, revokedAt: schema.centerStudents.shareRevokedAt,
    })
    .from(schema.centerStudents)
    .innerJoin(schema.users, eq(schema.users.id, schema.centerStudents.userId))
    .where(eq(schema.centerStudents.centerId, centerId))
    .orderBy(desc(schema.centerStudents.createdAt));
  if (rows.length === 0) return [];
  const ents = await db
    .select({ userId: schema.entitlements.userId, tier: schema.entitlements.tier, endsAt: schema.entitlements.endsAt })
    .from(schema.entitlements)
    .innerJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .where(and(eq(schema.centerOrders.centerId, centerId), inArray(schema.entitlements.userId, rows.map((r) => r.userId))))
    .orderBy(desc(schema.entitlements.endsAt));
  return rows.map((r) => {
    const mine = ents.filter((e) => e.userId === r.userId);
    return {
      userPublicId: r.publicId, email: r.email, since: r.since, sharing: shareActive(r.consentAt, r.revokedAt),
      offeredEndsAt: mine[0]?.endsAt ?? null, offeredTier: (mine[0]?.tier as AccessTier) ?? null, unitsUsed: mine.length, extendable: !r.blocked,
    };
  });
}

export type ExtendResult = { ok: true; endsAt: Date } | { ok: false; reason: "not-found" | "not-approved" | "no-stock" };

/**
 * Prolongation par le centre (règles 27 et 28) : une unité du palier choisi, 30 jours calculés comme à l'activation,
 * e-mail d'information à l'élève. Sous verrou du centre, comme l'activation.
 */
export async function extendStudent(centerId: number, actorUserId: number, userPublicId: string, tier: AccessTier): Promise<ExtendResult> {
  const result = await db.transaction(async (tx): Promise<ExtendResult & { email?: string; locale?: string; centerName?: string }> => {
    const center = await lockCenter(tx, centerId);
    if (!center || center.status !== "approved") return { ok: false, reason: "not-approved" };
    const [student] = await tx
      .select({ id: schema.users.id, email: schema.users.email, locale: schema.users.locale, blocked: schema.users.blocked })
      .from(schema.centerStudents)
      .innerJoin(schema.users, eq(schema.users.id, schema.centerStudents.userId))
      .where(and(eq(schema.centerStudents.centerId, centerId), eq(schema.users.publicId, userPublicId)))
      .limit(1);
    if (!student || student.blocked) return { ok: false, reason: "not-found" };
    // Le disponible, pas seulement le stock : les unités réservées par des invitations en attente restent à elles (règle 8).
    if ((await getCenterStock(centerId, tx))[tier].available < 1) return { ok: false, reason: "no-stock" };
    const lotId = await takeUnit(tx, { centerId, tier, kind: "extension", userId: student.id, actorUserId, invitationId: null });
    if (lotId === null) return { ok: false, reason: "no-stock" };
    const ent = await openEntitlement(tx, { userId: student.id, tier, source: "center", centerOrderId: lotId });
    if (!ent) throw new Error("Droit non créé");
    return { ok: true, endsAt: ent.endsAt, email: student.email, locale: student.locale, centerName: center.name };
  });
  if (!result.ok) return result;
  await audit(actorUserId, "center.extend", `user:${userPublicId} tier:${tier}`);
  // L'e-mail part après la transaction ; un échec d'envoi n'annule pas la prolongation.
  try {
    await sendAccessExtendedEmail(result.email!, result.locale!, result.centerName!, tier, result.endsAt, `${appUrl()}/${result.locale}/dashboard`);
  } catch (e) {
    console.error("E-mail de prolongation non envoyé", e);
  }
  return { ok: true, endsAt: result.endsAt };
}

// ---------- Côté élève ----------

export type AccessPeriod = {
  tier: AccessTier;
  startsAt: Date; // début effectif : un accès offert pendant un autre peut commencer plus tard
  endsAt: Date;
  upcoming: boolean;
  centerName: string | null; // « Offert par »
};

/** Accès en cours et à venir (écran E7), triés par début effectif. */
export async function listMyAccessPeriods(userId: number): Promise<AccessPeriod[]> {
  const now = new Date();
  const rows = await db
    .select({
      tier: schema.entitlements.tier, startsAt: schema.entitlements.startsAt, endsAt: schema.entitlements.endsAt, centerName: schema.diveCenters.name,
    })
    .from(schema.entitlements)
    .leftJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .leftJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(and(eq(schema.entitlements.userId, userId), gt(schema.entitlements.endsAt, now)));
  return rows
    .map((r) => {
      const startsAt = effectiveStart(r.startsAt, r.endsAt, ACCESS_DAYS);
      return { tier: r.tier as AccessTier, startsAt, endsAt: r.endsAt, upcoming: startsAt > now, centerName: r.centerName };
    })
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.endsAt.getTime() - b.endsAt.getTime());
}

export type MyCenterLink = { centerPublicId: string; name: string; sharing: boolean };

/** Centres qui ont offert un accès à l'élève, avec l'accord de partage de chacun (règle 29). */
export async function listMyCenters(userId: number): Promise<MyCenterLink[]> {
  const rows = await db
    .select({
      publicId: schema.diveCenters.publicId, name: schema.diveCenters.name,
      consentAt: schema.centerStudents.shareConsentAt, revokedAt: schema.centerStudents.shareRevokedAt,
    })
    .from(schema.centerStudents)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerStudents.centerId))
    .where(eq(schema.centerStudents.userId, userId))
    .orderBy(schema.centerStudents.createdAt);
  return rows.map((r) => ({ centerPublicId: r.publicId, name: r.name, sharing: shareActive(r.consentAt, r.revokedAt) }));
}

/** Donne ou retire l'accord de partage avec un centre. Le retrait prend effet tout de suite (règle 31). */
export async function setShareConsent(userId: number, centerPublicId: string, share: boolean): Promise<boolean> {
  const [center] = await db.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.publicId, centerPublicId)).limit(1);
  if (!center) return false;
  const where = and(eq(schema.centerStudents.centerId, center.id), eq(schema.centerStudents.userId, userId));
  const updated = share
    ? await db.update(schema.centerStudents).set({ shareConsentAt: new Date(), shareRevokedAt: null }).where(where).returning({ c: schema.centerStudents.centerId })
    : await db
        .update(schema.centerStudents)
        .set({ shareRevokedAt: new Date() })
        .where(and(where, isNull(schema.centerStudents.shareRevokedAt), sql`${schema.centerStudents.shareConsentAt} is not null`))
        .returning({ c: schema.centerStudents.centerId });
  if (updated.length > 0) await audit(userId, share ? "center.share.on" : "center.share.off", `center:${centerPublicId}`);
  return true;
}
