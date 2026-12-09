import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { appUrl } from "../config";
import { audit } from "../audit";
import { sendCenterDecisionEmail, sendInvitationsCancelledEmail, sendRefundFailedEmail } from "../email";
import type { AccessTier } from "../access-window";
import { cancelExcessInvitations, getCenterStock, lockCenter } from "./center-stock";
import { paymentsMode, stripe } from "./stripe-client";
import type { Tx } from "./entitlements";

// Remboursement des unités inutilisées et contestations de paiement des lots (étape 6 de docs/21, règles 34 à 39).

export const REFUND_DAYS = 14;
const DAY_MS = 86_400_000;

type LotRow = typeof schema.centerOrders.$inferSelect;

/** Unités qu'un lot peut encore rembourser : jamais utilisées, lot payé il y a moins de 14 jours, non expiré, payé (pas offert). */
export function refundableUnits(lot: Pick<LotRow, "status" | "paidAt" | "expiresAt" | "packSize" | "unitsUsed" | "unitsRefunding" | "unitsRefunded" | "amountCents">, now = Date.now()): number {
  if (lot.status !== "paid" || !lot.paidAt || !lot.amountCents || lot.amountCents <= 0) return 0;
  if (now - lot.paidAt.getTime() > REFUND_DAYS * DAY_MS) return 0;
  if (!lot.expiresAt || lot.expiresAt.getTime() <= now) return 0;
  return Math.max(0, lot.packSize - lot.unitsUsed - lot.unitsRefunding - lot.unitsRefunded);
}

/**
 * Montant remboursé pour n unités : la part du montant payé, taxe comprise (règle 34). Plafonné à ce qui n'a pas
 * déjà été remboursé ou demandé : un geste fait à la main dans Stripe ne rend pas la demande impossible.
 */
export function refundAmountCents(lot: Pick<LotRow, "amountCents" | "packSize"> & Partial<Pick<LotRow, "amountRefundedCents" | "unitsRefunding">>, units: number): number {
  const paid = lot.amountCents ?? 0;
  const share = (n: number) => Math.round((paid * n) / lot.packSize);
  const left = paid - (lot.amountRefundedCents ?? 0) - share(lot.unitsRefunding ?? 0);
  return Math.max(0, Math.min(share(units), left));
}

/**
 * Unités correspondant à un montant remboursé cumulé. Arrondi à l'unité inférieure, avec une petite marge pour
 * les arrondis au centime de nos propres remboursements : un geste commercial partiel ne retire pas une unité entière.
 */
export function unitsForRefundedAmount(lot: Pick<LotRow, "amountCents" | "packSize">, cumulativeCents: number): number {
  if (!lot.amountCents) return 0;
  // Demi-centime de marge : nos propres montants sont arrondis au centime (refundAmountCents).
  return Math.floor(((cumulativeCents + 0.5) * lot.packSize) / lot.amountCents);
}

/**
 * Vrai si les unités restantes du lot sont déjà sorties du journal : lot contesté, expiration ou fermeture du centre inscrite.
 * Un changement de compteurs sur un tel lot ne doit plus rien inscrire au journal, sinon il compterait deux fois.
 */
async function leftAlreadyWrittenOff(tx: Tx, lot: Pick<LotRow, "id" | "status">): Promise<boolean> {
  if (lot.status !== "paid") return true;
  const [row] = await tx.execute<{ n: number }>(sql`select count(*)::int as n from center_unit_movements where order_id = ${lot.id} and kind in ('expiry', 'closure')`);
  return Number(row?.n ?? 0) > 0;
}

async function centerLot(centerId: number, orderPublicId: string, tx?: Tx): Promise<LotRow | null> {
  const runner = tx ?? db;
  const q = runner
    .select()
    .from(schema.centerOrders)
    .where(and(eq(schema.centerOrders.publicId, orderPublicId), eq(schema.centerOrders.centerId, centerId)))
    .limit(1);
  const [row] = tx ? await q.for("update") : await q;
  return row ?? null;
}

export type RefundPreview = {
  orderPublicId: string; tier: AccessTier; packSize: number; units: number; amountCents: number; currency: string;
  refundUntil: Date; cancelInvitations: number;
};

/** Ce que le remboursement ferait, affiché avant confirmation, y compris les invitations qui seraient annulées (règle 37). */
export async function previewRefund(centerId: number, orderPublicId: string): Promise<RefundPreview | null> {
  const lot = await centerLot(centerId, orderPublicId);
  if (!lot) return null;
  const units = refundableUnits(lot);
  if (units === 0) return null;
  const st = (await getCenterStock(centerId))[lot.tier as AccessTier];
  return {
    orderPublicId, tier: lot.tier as AccessTier, packSize: lot.packSize, units, amountCents: refundAmountCents(lot, units), currency: lot.currency ?? "eur",
    refundUntil: new Date(lot.paidAt!.getTime() + REFUND_DAYS * DAY_MS), cancelInvitations: Math.max(0, st.pending - (st.stock - units)),
  };
}

async function managerOf(centerId: number) {
  const [row] = await db
    .select({ email: schema.users.email, locale: schema.users.locale, name: schema.diveCenters.name, publicId: schema.diveCenters.publicId })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(eq(schema.diveCenters.id, centerId))
    .limit(1);
  if (!row) return null;
  const locale = row.locale === "fr" ? "fr" : "en";
  return { ...row, locale, url: `${appUrl()}/${locale}/center` };
}

export async function notifyCancelled(centerId: number, reason: "expiry" | "refund" | "dispute", emails: string[]) {
  if (emails.length === 0) return;
  const m = await managerOf(centerId);
  if (!m) return;
  await sendInvitationsCancelledEmail(m.email, m.locale, m.name, reason, emails, m.url).catch(() => audit(null, "email.failed", "invitations annulées"));
}

class NothingToRefund extends Error {}

export type RefundResult = { ok: true; units: number; cancelled: number; pending: boolean } | { ok: false; reason: "not-found" | "not-approved" | "failed" };

/**
 * Remboursement des unités inutilisées d'un lot (règles 34 à 38). Les unités passent « en cours de remboursement »
 * et sortent du stock sous verrou du centre, puis le serveur demande le remboursement partiel à Stripe.
 * S'il refuse, les unités reviennent au stock et rien d'autre n'a bougé (règle 35). S'il accepte, les invitations
 * qui dépassent alors le disponible sont annulées (règle 37). Le webhook `charge.refunded` confirme ensuite.
 */
export async function requestRefund(centerId: number, actorUserId: number, orderPublicId: string): Promise<RefundResult> {
  const prepared = await db.transaction(async (tx) => {
    const center = await lockCenter(tx, centerId);
    // Un centre suspendu garde le droit de se faire rembourser ses unités inutilisées ; un centre fermé, non.
    if (!center || (center.status !== "approved" && center.status !== "suspended")) return { error: "not-approved" as const };
    const lot = await centerLot(centerId, orderPublicId, tx);
    if (!lot) return { error: "not-found" as const };
    const units = refundableUnits(lot);
    if (units === 0) return { error: "not-found" as const };
    await tx.update(schema.centerOrders).set({ unitsRefunding: sql`${schema.centerOrders.unitsRefunding} + ${units}` }).where(eq(schema.centerOrders.id, lot.id));
    const [move] = await tx
      .insert(schema.centerUnitMovements)
      .values({ centerId, orderId: lot.id, kind: "refund_requested", quantity: -units, actorUserId })
      .returning({ id: schema.centerUnitMovements.id });
    const amount = refundAmountCents(lot, units);
    if (amount <= 0) throw new NothingToRefund();
    return { error: null, lot, units, amount, moveId: move.id };
  }).catch((e) => {
    if (e instanceof NothingToRefund) return { error: "not-found" as const };
    throw e;
  });
  if (prepared.error !== null) return { ok: false, reason: prepared.error };
  const { lot, units, amount, moveId } = prepared;
  await audit(actorUserId, "center.refund.requested", `center-order:${orderPublicId} units:${units}`);

  const mode = paymentsMode();
  let outcome: "accepted" | "refused" | "unknown" = "refused";
  // Invitations déjà annulées par la confirmation immédiate du mode simulé (elles ont déjà leur e-mail).
  let confirmedCancelled = 0;
  if (mode === "stripe" && lot.stripePaymentIntentId) {
    const create = () =>
      stripe()!.refunds.create(
        { payment_intent: lot.stripePaymentIntentId!, amount, metadata: { kind: "center_order", order: lot.publicId, units: String(units) } },
        // Une clé par demande : un double envoi ou une nouvelle tentative ne rembourse pas deux fois.
        { idempotencyKey: `refund/center/${lot.publicId}/${moveId}` },
      );
    // Une coupure réseau ou une erreur du serveur Stripe ne dit pas si le remboursement a eu lieu :
    // une nouvelle tentative avec la même clé le dit. Seul un refus explicite rend les unités au stock.
    const ambiguous = (e: unknown) => {
      const type = (e as { type?: string })?.type;
      return type === "StripeConnectionError" || type === "StripeAPIError" || type === "StripeRateLimitError";
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await create();
        outcome = "accepted";
        break;
      } catch (e) {
        outcome = ambiguous(e) ? "unknown" : "refused";
        if (outcome === "refused") break;
      }
    }
  } else if (mode === "fake" && !lot.stripePaymentIntentId) {
    // Développement uniquement : pas de Stripe, la confirmation est immédiate, comme si le webhook était arrivé.
    confirmedCancelled = (await applyLotRefundTotal(lot.id, lot.amountRefundedCents + amount)).length;
    outcome = "accepted";
  }
  if (outcome === "refused") {
    await cancelRefund(centerId, lot.id, units);
    const m = await managerOf(centerId);
    if (m) await sendRefundFailedEmail(m.email, m.locale, m.name, units, m.url).catch(() => audit(null, "email.failed", "remboursement refusé"));
    return { ok: false, reason: "failed" };
  }
  if (outcome === "unknown") {
    // Stripe n'a pas répondu : les unités restent « en cours de remboursement » et aucune invitation n'est annulée.
    // Le webhook « charge.refunded » confirmera (et annulera alors les invitations en trop) ; sinon l'admin
    // rend les unités au stock depuis la fiche du centre (releaseRefundingUnits).
    await audit(null, "center.refund.unknown", `center-order:${lot.publicId} units:${units}`);
    return { ok: true, units, cancelled: 0, pending: true };
  }
  const cancelled = await db.transaction(async (tx) => {
    await lockCenter(tx, centerId);
    return cancelExcessInvitations(tx, centerId, lot.tier as AccessTier);
  });
  await notifyCancelled(centerId, "refund", cancelled);
  return { ok: true, units, cancelled: cancelled.length + confirmedCancelled, pending: false };
}

/**
 * Décision de l'admin sur un remboursement resté sans réponse de Stripe : après avoir vérifié dans Stripe qu'aucun
 * remboursement n'a eu lieu, les unités « en cours de remboursement » du lot reviennent au stock.
 */
export async function releaseRefundingUnits(lotId: number): Promise<number> {
  const [lot] = await db.select({ centerId: schema.centerOrders.centerId, units: schema.centerOrders.unitsRefunding }).from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).limit(1);
  if (!lot || lot.units === 0) return 0;
  return cancelRefund(lot.centerId, lotId, lot.units);
}

/**
 * Remboursement refusé : les unités en cours reviennent au stock. Seulement celles qui sont encore en cours :
 * si le webhook a déjà confirmé le remboursement entre-temps, il n'y a rien à rendre.
 */
async function cancelRefund(centerId: number, lotId: number, units: number): Promise<number> {
  const returned = await db.transaction(async (tx) => {
    await lockCenter(tx, centerId);
    const [lot] = await tx.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).for("update").limit(1);
    if (!lot) return 0;
    const back = Math.min(units, lot.unitsRefunding);
    if (back === 0) return 0;
    await tx.update(schema.centerOrders).set({ unitsRefunding: lot.unitsRefunding - back }).where(eq(schema.centerOrders.id, lotId));
    const written = await leftAlreadyWrittenOff(tx, lot);
    await tx.insert(schema.centerUnitMovements).values({ centerId, orderId: lotId, kind: "refund_cancelled", quantity: written ? 0 : back });
    return back;
  });
  await audit(null, "center.refund.failed", `center-order-id:${lotId} units:${returned}`);
  return returned;
}

/**
 * Montant remboursé cumulé d'un lot, reçu du webhook `charge.refunded` (règle 36). Idempotent : seul un cumul plus
 * grand que celui déjà connu change quelque chose. Les unités correspondantes confirment d'abord celles en cours de
 * remboursement, puis sortent du stock (remboursement fait à la main dans Stripe). Jamais les unités déjà utilisées (règle 38).
 * Retourne les adresses des invitations annulées au passage.
 */
export async function applyLotRefundTotal(lotId: number, cumulativeCents: number, eventAt: Date | null = null): Promise<string[]> {
  const result = await db.transaction(async (tx) => {
    const [head] = await tx.select({ centerId: schema.centerOrders.centerId }).from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).limit(1);
    if (!head) return null;
    await lockCenter(tx, head.centerId);
    const [lot] = await tx.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).for("update").limit(1);
    if (!lot || !lot.amountCents || cumulativeCents <= lot.amountRefundedCents) return null;
    // Événement émis avant un échec de remboursement déjà traité, et livré en retard : son cumul n'est plus vrai.
    if (eventAt && lot.refundFailedAt && eventAt.getTime() < lot.refundFailedAt.getTime()) return null;
    const target = Math.min(lot.packSize - lot.unitsUsed, unitsForRefundedAmount(lot, cumulativeCents));
    const delta = Math.max(0, target - lot.unitsRefunded);
    const fromRefunding = Math.min(delta, lot.unitsRefunding);
    const left = lot.packSize - lot.unitsUsed - lot.unitsRefunding - lot.unitsRefunded;
    const fromStock = Math.min(delta - fromRefunding, left);
    await tx
      .update(schema.centerOrders)
      .set({
        amountRefundedCents: cumulativeCents,
        unitsRefunding: lot.unitsRefunding - fromRefunding,
        unitsRefunded: lot.unitsRefunded + fromRefunding + fromStock,
      })
      .where(eq(schema.centerOrders.id, lot.id));
    const writtenOff = await leftAlreadyWrittenOff(tx, lot);
    if (fromRefunding + fromStock > 0) {
      // Quantité : seules les unités qui sortent du stock maintenant. Celles en cours de remboursement en sont déjà sorties,
      // et celles d'un lot expiré ou contesté aussi.
      await tx.insert(schema.centerUnitMovements).values({ centerId: lot.centerId, orderId: lot.id, kind: "refund_confirmed", quantity: writtenOff ? 0 : -fromStock });
    }
    // Aussi quand les unités étaient déjà « en cours » : après une réponse incertaine de Stripe, rien n'a encore été annulé.
    const cancelled = fromRefunding + fromStock > 0 && !writtenOff ? await cancelExcessInvitations(tx, lot.centerId, lot.tier as AccessTier) : [];
    return { centerId: lot.centerId, publicId: lot.publicId, units: fromRefunding + fromStock, cancelled };
  });
  if (!result) return [];
  await audit(null, "center.refund.confirmed", `center-order:${result.publicId} units:${result.units}`);
  await notifyCancelled(result.centerId, "refund", result.cancelled);
  return result.cancelled;
}

/**
 * Contestation de paiement sur un lot (règle 39) : ses unités restantes sont retirées, les invitations en attente
 * au-delà du disponible annulées, et le centre suspendu jusqu'à décision de l'admin. Les accès déjà ouverts restent.
 */
export async function applyLotDispute(lotId: number): Promise<void> {
  const result = await db.transaction(async (tx) => {
    const [head] = await tx.select({ centerId: schema.centerOrders.centerId }).from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).limit(1);
    if (!head) return null;
    await lockCenter(tx, head.centerId);
    const [lot] = await tx
      .update(schema.centerOrders)
      .set({ status: "disputed" })
      .where(and(eq(schema.centerOrders.id, lotId), eq(schema.centerOrders.status, "paid")))
      .returning();
    if (!lot) return null;
    const left = lot.packSize - lot.unitsUsed - lot.unitsRefunding - lot.unitsRefunded;
    // Un lot dont l'expiration est déjà inscrite n'a plus rien à retirer du journal.
    const expired = await leftAlreadyWrittenOff(tx, { id: lot.id, status: "paid" });
    if (left > 0 && !expired) await tx.insert(schema.centerUnitMovements).values({ centerId: lot.centerId, orderId: lot.id, kind: "dispute", quantity: -left });
    const cancelled = await cancelExcessInvitations(tx, lot.centerId, lot.tier as AccessTier);
    const suspended = await tx
      .update(schema.diveCenters)
      .set({ status: "suspended", reviewNote: "Contestation de paiement", reviewedAt: new Date() })
      .where(and(eq(schema.diveCenters.id, lot.centerId), eq(schema.diveCenters.status, "approved")))
      .returning({ id: schema.diveCenters.id });
    return { centerId: lot.centerId, publicId: lot.publicId, cancelled, suspended: suspended.length > 0 };
  });
  if (!result) return;
  await audit(null, "center.order.disputed", `center-order:${result.publicId}`);
  await notifyCancelled(result.centerId, "dispute", result.cancelled);
  if (result.suspended) {
    const m = await managerOf(result.centerId);
    if (m) {
      await audit(null, "center.suspend", `center:${m.publicId}`);
      await sendCenterDecisionEmail(m.email, m.locale, "suspended", m.name, m.locale === "fr" ? "Contestation de paiement" : "Payment dispute", m.url).catch(() =>
        audit(null, "email.failed", "suspension après contestation"),
      );
    }
  }
}

/** Lot payé avec ce paiement Stripe, pour router les événements de remboursement et de contestation. */
export async function lotByPaymentIntent(intentId: string): Promise<number | null> {
  const [row] = await db.select({ id: schema.centerOrders.id }).from(schema.centerOrders).where(eq(schema.centerOrders.stripePaymentIntentId, intentId)).limit(1);
  return row?.id ?? null;
}

/**
 * Remboursement annoncé puis échoué chez Stripe (événement `charge.refund.updated` ou `refund.failed`, état « failed ») :
 * le montant revient, et les unités correspondantes reviennent au stock du lot.
 * - Une seule fois par remboursement : les deux événements portent le même identifiant, inscrit dans la même
 *   transaction que le traitement. Si le traitement échoue, rien n'est inscrit et Stripe renvoie l'événement.
 * - L'échec peut arriver avant que « charge.refunded » ait été traité : le montant n'est alors pas encore compté,
 *   et ce sont les unités encore « en cours de remboursement » qui reviennent. La date de l'échec est gardée pour
 *   écarter ce « charge.refunded » s'il arrive ensuite.
 */
export async function applyLotRefundFailed(lotId: number, failedCents: number, refundId: string, eventAt: Date): Promise<void> {
  const result = await db.transaction(async (tx) => {
    const [head] = await tx.select({ centerId: schema.centerOrders.centerId }).from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).limit(1);
    if (!head) return null;
    await lockCenter(tx, head.centerId);
    const [lot] = await tx.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).for("update").limit(1);
    if (!lot || failedCents <= 0) return null;
    const first = await tx.insert(schema.stripeEvents).values({ eventId: `refund-failed:${refundId}`, type: "refund.failed" }).onConflictDoNothing().returning();
    if (first.length === 0) return null;
    const counted = Math.min(failedCents, lot.amountRefundedCents);
    const cumulative = lot.amountRefundedCents - counted;
    // Part déjà confirmée par « charge.refunded » : les unités remboursées reviennent.
    const back = Math.max(0, lot.unitsRefunded - unitsForRefundedAmount(lot, cumulative));
    // Part pas encore confirmée : les unités attendaient encore la confirmation.
    const waiting = Math.min(lot.unitsRefunding, unitsForRefundedAmount(lot, failedCents - counted));
    const failedAt = lot.refundFailedAt && lot.refundFailedAt > eventAt ? lot.refundFailedAt : eventAt;
    await tx
      .update(schema.centerOrders)
      .set({ amountRefundedCents: cumulative, unitsRefunded: lot.unitsRefunded - back, unitsRefunding: lot.unitsRefunding - waiting, refundFailedAt: failedAt })
      .where(eq(schema.centerOrders.id, lot.id));
    if (back + waiting > 0) {
      const written = await leftAlreadyWrittenOff(tx, lot);
      await tx.insert(schema.centerUnitMovements).values({ centerId: lot.centerId, orderId: lot.id, kind: "refund_cancelled", quantity: written ? 0 : back + waiting });
    }
    return { publicId: lot.publicId, back: back + waiting };
  });
  if (result) await audit(null, "center.refund.failed", `center-order:${result.publicId} units:${result.back}`);
}

/**
 * Contestation close en faveur du vendeur, ou décision de l'admin : le lot redevient payé et ses unités restantes
 * reviennent au stock. Le centre reste suspendu : sa réactivation est une décision distincte de l'admin (règle 39).
 */
export async function restoreDisputedLot(lotId: number, actorUserId: number | null): Promise<boolean> {
  const result = await db.transaction(async (tx) => {
    const [head] = await tx.select({ centerId: schema.centerOrders.centerId }).from(schema.centerOrders).where(eq(schema.centerOrders.id, lotId)).limit(1);
    if (!head) return null;
    const center = await lockCenter(tx, head.centerId);
    const [lot] = await tx
      .update(schema.centerOrders)
      .set({ status: "paid" })
      .where(and(eq(schema.centerOrders.id, lotId), eq(schema.centerOrders.status, "disputed")))
      .returning();
    if (!lot) return null;
    const left = lot.packSize - lot.unitsUsed - lot.unitsRefunding - lot.unitsRefunded;
    // Lot expiré, ou centre fermé entre-temps (la fermeture n'inscrit rien pour un lot contesté) : les unités
    // restent perdues, le mouvement est écrit à zéro pour garder la trace sans fausser le journal.
    const lost = (await leftAlreadyWrittenOff(tx, lot)) || center?.status === "closed";
    if (left > 0) await tx.insert(schema.centerUnitMovements).values({ centerId: lot.centerId, orderId: lot.id, kind: "dispute_won", quantity: lost ? 0 : left, actorUserId });
    return lot.publicId;
  });
  if (!result) return false;
  await audit(actorUserId, "center.order.restored", `center-order:${result}`);
  return true;
}
