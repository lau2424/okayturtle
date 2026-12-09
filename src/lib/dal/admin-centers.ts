import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";
import type { AccessTier } from "../access-window";
import { audit } from "../audit";
import { requireAdmin } from "./auth";
import type { CenterStatus } from "./centers";
import { applyCenterDecision, type CenterDecision } from "./center-decisions";
import { MAX_GIFT_UNITS, applyGift, computeCenterIndicators } from "./center-admin-core";

export { MAX_GIFT_UNITS };
import { getCenterStock } from "./center-stock";
import { listCenterInvitations } from "./center-invitations";
import { listCenterStudents } from "./center-students";
import { releaseRefundingUnits, restoreDisputedLot } from "./center-refunds";

export type { CenterDecision };

// Administration des espaces centre. Les fonctions appelées par les actions vérifient elles-mêmes le rôle admin.

export const CENTER_STATUSES: CenterStatus[] = ["pending", "approved", "refused", "suspended", "closed"];

/**
 * Liste des centres, avec recherche sur le nom ou l'adresse du gérant. Pour chacun : stock par palier,
 * unités achetées et activées, chiffre d'affaires (hors unités offertes, remboursements déduits).
 */
export async function listCenters(status: CenterStatus | null, search = "") {
  await requireAdmin();
  const q = search.trim().slice(0, 100);
  const like = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  const rows = await db
    .select({
      publicId: schema.diveCenters.publicId,
      name: schema.diveCenters.name,
      country: schema.diveCenters.country,
      vatNumber: schema.diveCenters.vatNumber,
      website: schema.diveCenters.website,
      status: schema.diveCenters.status,
      reviewNote: schema.diveCenters.reviewNote,
      createdAt: schema.diveCenters.createdAt,
      managerEmail: schema.users.email,
      managerBlocked: schema.users.blocked,
      // Mêmes définitions que les ventes et les indicateurs : achats payés, hors unités offertes, remboursements déduits.
      bought: sql<number>`(select coalesce(sum(o.pack_size), 0)::int from center_orders o where o.center_id = ${schema.diveCenters.id} and o.status in ('paid', 'disputed') and o.amount_cents > 0)`,
      used: sql<number>`(select coalesce(sum(o.units_used), 0)::int from center_orders o where o.center_id = ${schema.diveCenters.id} and o.status in ('paid', 'disputed') and o.amount_cents > 0)`,
      revenue: sql<number>`(select coalesce(sum(o.amount_cents - o.amount_refunded_cents), 0)::int from center_orders o where o.center_id = ${schema.diveCenters.id} and o.status = 'paid' and o.amount_cents > 0)`,
      stockDm: sql<number>`(select coalesce(sum(o.pack_size - o.units_used - o.units_refunding - o.units_refunded), 0)::int from center_orders o where o.center_id = ${schema.diveCenters.id} and o.status = 'paid' and o.expires_at > now() and o.tier = 'divemaster' and ${schema.diveCenters.status} <> 'closed')`,
      stockInst: sql<number>`(select coalesce(sum(o.pack_size - o.units_used - o.units_refunding - o.units_refunded), 0)::int from center_orders o where o.center_id = ${schema.diveCenters.id} and o.status = 'paid' and o.expires_at > now() and o.tier = 'instructor' and ${schema.diveCenters.status} <> 'closed')`,
    })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(
      and(
        status ? eq(schema.diveCenters.status, status) : undefined,
        q ? sql`(${schema.diveCenters.name} ilike ${like} or ${schema.users.email} ilike ${like})` : undefined,
      ),
    )
    .orderBy(desc(schema.diveCenters.createdAt))
    .limit(500);
  return rows.map((r) => ({
    ...r, bought: Number(r.bought), used: Number(r.used), revenueCents: Number(r.revenue), stock: { divemaster: Number(r.stockDm), instructor: Number(r.stockInst) },
  }));
}

/**
 * Décision de l'admin. La mise à jour vérifie l'état de départ dans la même requête :
 * deux décisions simultanées ne s'écrasent pas. Retourne false si le changement n'est pas permis.
 */
export async function decideCenter(centerPublicId: string, decision: CenterDecision, note: string): Promise<boolean> {
  const admin = await requireAdmin();
  return applyCenterDecision(admin.id, centerPublicId, decision, note);
}

/** Fiche d'un centre pour l'admin : lots, invitations, élèves, journal des mouvements d'unités. */
export async function getCenterDetail(centerPublicId: string) {
  await requireAdmin();
  const [center] = await db
    .select({
      id: schema.diveCenters.id, publicId: schema.diveCenters.publicId, name: schema.diveCenters.name, country: schema.diveCenters.country,
      vatNumber: schema.diveCenters.vatNumber, website: schema.diveCenters.website, emailLocale: schema.diveCenters.emailLocale,
      status: schema.diveCenters.status, reviewNote: schema.diveCenters.reviewNote, reviewedAt: schema.diveCenters.reviewedAt,
      createdAt: schema.diveCenters.createdAt, managerEmail: schema.users.email, managerBlocked: schema.users.blocked,
    })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(eq(schema.diveCenters.publicId, centerPublicId))
    .limit(1);
  if (!center) return null;
  const [stock, lots, invitations, students, movements, renames] = await Promise.all([
    getCenterStock(center.id),
    db
      .select()
      .from(schema.centerOrders)
      .where(and(eq(schema.centerOrders.centerId, center.id), inArray(schema.centerOrders.status, ["paid", "disputed", "failed"])))
      .orderBy(desc(schema.centerOrders.createdAt))
      .limit(200),
    listCenterInvitations(center.id),
    listCenterStudents(center.id),
    db.execute<{ id: number; kind: string; quantity: number; created_at: Date; lot: string | null; user_email: string | null; actor_email: string | null; invitation_email: string | null }>(sql`
      select m.id, m.kind, m.quantity, m.created_at, o.public_id as lot, u.email as user_email, a.email as actor_email, i.email as invitation_email
      from center_unit_movements m
      left join center_orders o on o.id = m.order_id
      left join users u on u.id = m.user_id
      left join users a on a.id = m.actor_user_id
      left join center_invitations i on i.id = m.invitation_id
      where m.center_id = ${center.id}
      order by m.created_at desc, m.id desc
      limit 300
    `),
    db
      .select({ action: schema.auditLog.action, target: schema.auditLog.target, createdAt: schema.auditLog.createdAt })
      .from(schema.auditLog)
      // Préfixe comparé tel quel : un « _ » dans l'identifiant n'est pas un joker.
      .where(sql`left(${schema.auditLog.target}, ${("center:" + center.publicId).length}) = ${"center:" + center.publicId}`)
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(50),
  ]);
  return {
    // Sans l'identifiant interne : seul le publicId sort de la couche de données.
    center: { ...center, id: undefined },
    stock,
    lots: lots.map((l) => ({
      publicId: l.publicId, tier: l.tier as AccessTier, packSize: l.packSize, unitPriceCents: l.unitPriceCents, amountCents: l.amountCents,
      amountRefundedCents: l.amountRefundedCents, status: l.status, paidAt: l.paidAt, expiresAt: l.expiresAt, used: l.unitsUsed,
      refunding: l.unitsRefunding, refunded: l.unitsRefunded, gift: (l.amountCents ?? 0) === 0 && l.status !== "failed",
      // Restants utilisables : zéro pour un lot expiré, contesté ou d'un centre fermé, comme côté centre.
      left: l.status === "paid" && l.expiresAt && l.expiresAt.getTime() > Date.now() && center.status !== "closed"
        ? Math.max(0, l.packSize - l.unitsUsed - l.unitsRefunding - l.unitsRefunded)
        : 0,
    })),
    invitations,
    students,
    movements: movements.map((m) => ({
      id: Number(m.id), kind: m.kind, quantity: Number(m.quantity), createdAt: new Date(m.created_at), lot: m.lot,
      who: m.user_email ?? m.invitation_email, actor: m.actor_email,
    })),
    history: renames,
  };
}

/**
 * Unités offertes par l'admin, avec motif : un lot à montant nul, valable 12 mois comme un lot payé,
 * jamais remboursable. Écrit au journal des mouvements (« gift ») et au journal d'audit avec le motif.
 */
export async function giftUnits(centerPublicId: string, tier: AccessTier, quantity: number, reason: string): Promise<boolean> {
  const admin = await requireAdmin();
  return applyGift(admin.id, centerPublicId, tier, quantity, reason);
}

/** Indicateurs de l'offre centres (section « Indicateurs » de docs/21). Les unités offertes ne comptent pas comme ventes. */
/** Rétablit un lot contesté (contestation gagnée) : ses unités restantes reviennent au stock. */
export async function restoreLot(lotPublicId: string): Promise<boolean> {
  const admin = await requireAdmin();
  const [lot] = await db.select({ id: schema.centerOrders.id }).from(schema.centerOrders).where(eq(schema.centerOrders.publicId, lotPublicId)).limit(1);
  return lot ? restoreDisputedLot(lot.id, admin.id) : false;
}

/**
 * Rend au stock les unités d'un lot restées « en cours de remboursement » après une réponse incertaine de Stripe.
 * À n'utiliser qu'après avoir vérifié dans Stripe qu'aucun remboursement n'a été fait.
 */
export async function releaseRefund(lotPublicId: string): Promise<boolean> {
  const admin = await requireAdmin();
  const [lot] = await db.select({ id: schema.centerOrders.id }).from(schema.centerOrders).where(eq(schema.centerOrders.publicId, lotPublicId)).limit(1);
  if (!lot) return false;
  const units = await releaseRefundingUnits(lot.id);
  if (units > 0) await audit(admin.id, "center.refund.released", `center-order:${lotPublicId} units:${units}`);
  return units > 0;
}

export async function getCenterIndicators() {
  await requireAdmin();
  return computeCenterIndicators();
}

