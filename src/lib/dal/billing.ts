import "server-only";
import Stripe from "stripe";
import { and, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { ACCESS_DAYS, appUrl, fakePaymentsEnabled } from "../config";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import { OFFERS, stripePriceId } from "../offers";
import type { CurrentUser } from "./auth";
import type { Tier } from "./catalog";

let stripeClient: Stripe | null = null;
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

export function paymentsMode(): "stripe" | "fake" | "off" {
  if (stripe()) return "stripe";
  return fakePaymentsEnabled() ? "fake" : "off";
}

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
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).limit(1);
    if (!order) return;
    const [existing] = await tx
      .select()
      .from(schema.entitlements)
      .where(
        and(
          eq(schema.entitlements.userId, order.userId),
          eq(schema.entitlements.tier, order.tier),
          gt(schema.entitlements.endsAt, new Date()),
        ),
      )
      .orderBy(desc(schema.entitlements.endsAt))
      .limit(1);
    // Une prolongation s'ajoute à la fin du droit en cours.
    const startsAt = existing ? existing.endsAt : new Date();
    const endsAt = new Date(startsAt.getTime() + ACCESS_DAYS * 86_400_000);
    const inserted = await tx
      .insert(schema.entitlements)
      .values({ userId: order.userId, tier: order.tier, startsAt: existing ? new Date() : startsAt, endsAt, orderId: order.id })
      .onConflictDoNothing({ target: schema.entitlements.orderId })
      .returning({ id: schema.entitlements.id });
    if (inserted.length === 0) return;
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
  });
}

/**
 * Retire l'accès ouvert par une commande remboursée ou contestée.
 * Les autres droits du compte (autre achat, accès offert) ne sont pas touchés.
 */
async function revokeOrder(paymentIntentId: string, status: "refunded" | "disputed"): Promise<void> {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.stripePaymentIntentId, paymentIntentId)).limit(1);
  if (!order) return;
  await db.transaction(async (tx) => {
    await tx.delete(schema.entitlements).where(eq(schema.entitlements.orderId, order.id));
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

/** Traitement d'un événement Stripe déjà authentifié par sa signature. */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  const [seen] = await db.select().from(schema.stripeEvents).where(eq(schema.stripeEvents.eventId, event.id)).limit(1);
  if (seen) return;

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== "unpaid" && session.client_reference_id) {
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
  } else if (event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await db
      .update(schema.orders)
      .set({ status: "failed" })
      .where(and(eq(schema.orders.stripeSessionId, session.id), eq(schema.orders.status, "pending")));
  } else if (event.type === "charge.refunded") {
    // Remboursement total uniquement : un geste partiel ne retire pas l'accès.
    const charge = event.data.object as Stripe.Charge;
    const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : (charge.payment_intent?.id ?? null);
    if (charge.refunded && intent) await revokeOrder(intent, "refunded");
  } else if (event.type === "charge.dispute.created") {
    const dispute = event.data.object as Stripe.Dispute;
    const intent = typeof dispute.payment_intent === "string" ? dispute.payment_intent : (dispute.payment_intent?.id ?? null);
    if (intent) await revokeOrder(intent, "disputed");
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
