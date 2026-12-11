import "server-only";
import { applyLotDispute, applyLotRefundFailed, applyLotRefundTotal, lotByPaymentIntent, restoreDisputedLot } from "./center-refunds";
import Stripe from "stripe";
import { and, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { appUrl } from "../config";
import { paymentsMode, stripe } from "./stripe-client";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import { OFFERS, stripePriceId } from "../offers";
import type { CurrentUser } from "./auth";
import type { Tier } from "./catalog";
import { openEntitlement, revokeEntitlement } from "./entitlements";
import { notifyAccessActivated } from "./lifecycle-emails";
import { CENTER_ORDER_KIND, handleCenterCheckoutCompleted, markCenterCheckoutFailed } from "./center-billing";

export { stripe, paymentsMode } from "./stripe-client";

async function currentEntitlement(userId: number, tier: Tier) {
  const [row] = await db
    .select()
    .from(schema.entitlements)
    .where(
      and(eq(schema.entitlements.userId, userId), eq(schema.entitlements.tier, tier), gt(schema.entitlements.endsAt, new Date())),
    )
    .orderBy(desc(schema.entitlements.endsAt))
    .limit(1);
  return row ?? null;
}

/**
 * Ouvre le droit d'accès lié à une commande. Idempotent :
 * la contrainte unique sur entitlements.order_id empêche tout doublon.
 */
export async function fulfillOrder(
  orderId: number,
  paid: { amountCents: number | null; currency: string | null; paymentIntentId?: string | null },
): Promise<void> {
  const done = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).limit(1);
    if (!order) return null;
    // Commande déjà remboursée ou contestée : un événement de paiement rejoué ou en retard ne rouvre jamais l'accès
    // (le droit retiré est supprimé, la contrainte unique ne suffirait donc plus à l'empêcher).
    if (order.status === "refunded" || order.status === "disputed") return null;
    // Une prolongation s'ajoute à la fin du droit en cours (voir openEntitlement).
    const opened = await openEntitlement(tx, { userId: order.userId, tier: order.tier as Tier, source: "purchase", orderId: order.id });
    if (!opened) return null;
    await tx
      .update(schema.orders)
      .set({
        status: "paid",
        paidAt: new Date(),
        amountCents: paid.amountCents,
        currency: paid.currency,
        stripePaymentIntentId: paid.paymentIntentId ?? null,
      })
      .where(eq(schema.orders.id, order.id));
    return { userId: order.userId, tier: order.tier as Tier, endsAt: opened.endsAt };
  });
  // Après la transaction, et seulement si le droit vient d'être ouvert : un événement rejoué n'écrit pas deux fois.
  if (done) await notifyAccessActivated(done.userId, { tier: done.tier, endsAt: done.endsAt, purchase: true });
}

/**
 * Retire l'accès ouvert par une commande remboursée ou contestée.
 * Les autres droits du compte restent, mais ceux empilés après lui reculent des jours retirés.
 */
async function revokeOrder(paymentIntentId: string, status: "refunded" | "disputed"): Promise<void> {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.stripePaymentIntentId, paymentIntentId)).limit(1);
  if (!order) return;
  await db.transaction(async (tx) => {
    const [ent] = await tx.select({ id: schema.entitlements.id }).from(schema.entitlements).where(eq(schema.entitlements.orderId, order.id)).limit(1);
    // Les droits empilés après celui-ci reculent d'autant : ils ne gardent pas les jours remboursés.
    if (ent) await revokeEntitlement(tx, ent.id);
    await tx.update(schema.orders).set({ status }).where(eq(schema.orders.id, order.id));
  });
  await audit(null, `order.${status}`, `order:${order.publicId}`);
}

/** Vrai si un prix de prolongation réduit est configuré pour ce palier. */
export function extensionDiscountConfigured(tier: Tier): boolean {
  return paymentsMode() !== "stripe" || stripePriceId(tier, "extension") !== null;
}

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; reason: "limited" | "off" | "no-price" | "error" | "covered" };

export async function createCheckout(user: CurrentUser, tier: Tier, locale: string): Promise<CheckoutResult> {
  if (!(await rateLimit(`checkout:${user.id}`, 10, 3600))) return { ok: false, reason: "limited" };
  const mode = paymentsMode();
  if (mode === "off") return { ok: false, reason: "off" };

  // Le palier moniteur inclut déjà le palier Divemaster : on évite un achat inutile.
  if (tier === "divemaster" && (await currentEntitlement(user.id, "instructor"))) return { ok: false, reason: "covered" };

  const kind = (await currentEntitlement(user.id, tier)) ? "extension" : "purchase";
  const [order] = await db
    .insert(schema.orders)
    .values({ publicId: newPublicId(), userId: user.id, tier, kind })
    .returning();
  await audit(user.id, "waiver.accepted", `order:${order.publicId}`);
  const returnUrl = `${appUrl()}/${locale}/checkout/return?order=${order.publicId}`;

  if (mode === "fake") {
    // Développement uniquement (voir fakePaymentsEnabled).
    await fulfillOrder(order.id, { amountCents: OFFERS[tier].amountCents, currency: "eur" });
    return { ok: true, url: returnUrl };
  }

  // Sans prix de prolongation configuré, la prolongation se fait au tarif normal.
  // La page des tarifs l'annonce dans ce cas (extensionDiscountConfigured).
  const price = stripePriceId(tier, kind) ?? (kind === "extension" ? stripePriceId(tier, "purchase") : null);
  if (!price) return { ok: false, reason: "no-price" };

  try {
    const session = await stripe()!.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [{ price, quantity: 1 }],
        client_reference_id: order.publicId,
        customer_email: user.email,
        locale: locale as Stripe.Checkout.SessionCreateParams.Locale,
        success_url: returnUrl,
        cancel_url: `${appUrl()}/${locale}/pricing`,
        ...(process.env.STRIPE_AUTOMATIC_TAX === "1" ? { automatic_tax: { enabled: true } } : {}),
      },
      { idempotencyKey: `checkout/${order.publicId}` },
    );
    if (!session.url) return { ok: false, reason: "error" };
    await db.update(schema.orders).set({ stripeSessionId: session.id }).where(eq(schema.orders.id, order.id));
    return { ok: true, url: session.url };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** Date d'émission d'un événement Stripe (secondes depuis 1970). null si elle manque : l'ordre n'est alors pas vérifié. */
function eventDate(event: Stripe.Event): Date | null {
  return Number.isFinite(event.created) ? new Date(event.created * 1000) : null;
}

/** Paiement terminé : crédite le lot d'un centre, ou ouvre l'accès du candidat. Sans effet si c'est déjà fait. */
async function applyCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  if (session.metadata?.kind === CENTER_ORDER_KIND) {
    // Lot d'un centre de plongée : crédite le stock du centre, jamais un accès candidat.
    await handleCenterCheckoutCompleted(session);
  } else if (session.payment_status !== "unpaid" && session.client_reference_id) {
    const [order] = await db
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.publicId, session.client_reference_id), eq(schema.orders.stripeSessionId, session.id)))
      .limit(1);
    if (order) {
      const intent = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
      await fulfillOrder(order.id, { amountCents: session.amount_total, currency: session.currency, paymentIntentId: intent });
    }
  }
}

/**
 * Stripe ne garantit pas l'ordre des événements : un remboursement ou un litige peut arriver avant
 * « checkout.session.completed ». Le paiement n'est alors rattaché à aucune commande, et l'événement serait
 * perdu : la commande passerait ensuite à « payée » malgré le remboursement ou le litige.
 * Si le paiement est inconnu, on retrouve sa session chez Stripe et on applique d'abord son paiement.
 * Une erreur de Stripe remonte : le webhook répond 500 et Stripe renvoie l'événement.
 */
async function catchUpCheckout(intentId: string | null): Promise<void> {
  if (!intentId) return;
  const [order] = await db.select({ id: schema.orders.id }).from(schema.orders).where(eq(schema.orders.stripePaymentIntentId, intentId)).limit(1);
  if (order || (await lotByPaymentIntent(intentId)) !== null) return;
  const client = stripe();
  if (!client) return;
  const sessions = await client.checkout.sessions.list({ payment_intent: intentId, limit: 1 });
  // Aucune session : paiement étranger à ce site (autre produit du même compte Stripe), rien à faire.
  if (sessions.data[0]) await applyCheckoutCompleted(sessions.data[0]);
}

/** Traitement d'un événement Stripe déjà authentifié par sa signature. */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  const [seen] = await db.select().from(schema.stripeEvents).where(eq(schema.stripeEvents.eventId, event.id)).limit(1);
  if (seen) return;

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await applyCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
  } else if (event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await markCenterCheckoutFailed(session.id);
    await db
      .update(schema.orders)
      .set({ status: "failed" })
      .where(and(eq(schema.orders.stripeSessionId, session.id), eq(schema.orders.status, "pending")));
  } else if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : (charge.payment_intent?.id ?? null);
    await catchUpCheckout(intent);
    const lotId = intent ? await lotByPaymentIntent(intent) : null;
    if (lotId !== null) {
      // Lot d'un centre : remboursement partiel ou total, calculé sur le montant remboursé cumulé (règle 36).
      await applyLotRefundTotal(lotId, charge.amount_refunded, eventDate(event));
    } else if (charge.refunded && intent) {
      // Achat d'un candidat : remboursement total uniquement, un geste partiel ne retire pas l'accès.
      await revokeOrder(intent, "refunded");
    }
  } else if (event.type === "charge.dispute.created") {
    const dispute = event.data.object as Stripe.Dispute;
    const intent = typeof dispute.payment_intent === "string" ? dispute.payment_intent : (dispute.payment_intent?.id ?? null);
    await catchUpCheckout(intent);
    const lotId = intent ? await lotByPaymentIntent(intent) : null;
    if (lotId !== null) await applyLotDispute(lotId);
    else if (intent) await revokeOrder(intent, "disputed");
  } else if (event.type === "charge.dispute.closed") {
    // Contestation gagnée sur un lot : ses unités reviennent. Le centre reste suspendu jusqu'à la décision de l'admin.
    const dispute = event.data.object as Stripe.Dispute;
    const intent = typeof dispute.payment_intent === "string" ? dispute.payment_intent : (dispute.payment_intent?.id ?? null);
    const lotId = intent ? await lotByPaymentIntent(intent) : null;
    if (lotId !== null && dispute.status === "won") await restoreDisputedLot(lotId, null);
  } else if (event.type === "charge.refund.updated" || event.type === "refund.failed") {
    // Remboursement d'un lot annoncé puis échoué : le montant et les unités reviennent.
    const refund = event.data.object as Stripe.Refund;
    const intent = typeof refund.payment_intent === "string" ? refund.payment_intent : (refund.payment_intent?.id ?? null);
    const lotId = intent ? await lotByPaymentIntent(intent) : null;
    // Les deux événements peuvent arriver pour le même remboursement : applyLotRefundFailed ne le traite qu'une fois.
    if (lotId !== null && refund.status === "failed") await applyLotRefundFailed(lotId, refund.amount, refund.id, eventDate(event) ?? new Date());
  }

  // Enregistré après traitement : si le traitement échoue, Stripe renvoie l'événement.
  await db.insert(schema.stripeEvents).values({ eventId: event.id, type: event.type }).onConflictDoNothing();
}

export async function getOrderStatus(user: CurrentUser, orderPublicId: string): Promise<"paid" | "pending" | "failed" | "refunded" | "disputed" | null> {
  const [order] = await db
    .select({ status: schema.orders.status })
    .from(schema.orders)
    .where(and(eq(schema.orders.publicId, orderPublicId), eq(schema.orders.userId, user.id)))
    .limit(1);
  if (!order) return null;
  return order.status as "paid" | "pending" | "failed" | "refunded" | "disputed";
}
