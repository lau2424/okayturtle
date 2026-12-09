import "server-only";
import Stripe from "stripe";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { adminEmails, appUrl } from "../config";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import { sendAdminCenterAlert } from "../email";
import { CENTER_CURRENCY, packTotalCents, unitPriceCents, unitsExpireAt, type PackSize } from "../center-offers";
import type { AccessTier } from "../access-window";
import { paymentsMode, stripe } from "./stripe-client";
import { getMyCenter, getMyCenterId } from "./centers";
import { REFUND_DAYS, refundableUnits } from "./center-refunds";
import type { CurrentUser } from "./auth";

// Achat des lots par les centres (étape 2 de docs/21). Le stock n'est crédité que par le webhook Stripe.

/** Marque des sessions Stripe des lots : le webhook s'en sert pour les distinguer des achats des candidats. */
export const CENTER_ORDER_KIND = "center_order";

/** Centre validé du compte connecté, ou null. Seul un centre validé achète. */
async function approvedCenterOf(user: CurrentUser) {
  const center = await getMyCenter(user.id);
  if (!center || center.status !== "approved") return null;
  const id = await getMyCenterId(user.id);
  return id ? { id, ...center } : null;
}

export type CenterCheckoutResult = { ok: true; url: string } | { ok: false; reason: "not-approved" | "limited" | "off" | "error" };

export async function createCenterCheckout(user: CurrentUser, tier: AccessTier, size: PackSize, locale: string): Promise<CenterCheckoutResult> {
  const center = await approvedCenterOf(user);
  if (!center) return { ok: false, reason: "not-approved" };
  if (!(await rateLimit(`center:checkout:${center.id}`, 10, 3600))) return { ok: false, reason: "limited" };
  const mode = paymentsMode();
  if (mode === "off") return { ok: false, reason: "off" };

  // Le prix est fixé ici, à partir de la grille : jamais reçu du navigateur.
  const unit = unitPriceCents(tier, size);
  const [order] = await db
    .insert(schema.centerOrders)
    .values({ publicId: newPublicId(), centerId: center.id, tier, packSize: size, unitPriceCents: unit })
    .returning();
  await audit(user.id, "center.checkout", `center-order:${order.publicId}`);
  const returnUrl = `${appUrl()}/${locale}/center/purchase?order=${order.publicId}`;

  if (mode === "fake") {
    // Développement uniquement (voir fakePaymentsEnabled).
    await fulfillCenterOrder(order.id, { amountCents: packTotalCents(tier, size), currency: CENTER_CURRENCY, paymentIntentId: null, invoiceId: null });
    return { ok: true, url: returnUrl };
  }

  const tierName = tier === "instructor" ? "Instructor" : "Divemaster";
  try {
    const session = await stripe()!.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: size,
            price_data: {
              currency: CENTER_CURRENCY,
              unit_amount: unit,
              // Prix hors taxe : la TVA s'ajoute au paiement, selon le pays et le numéro de TVA du centre.
              tax_behavior: "exclusive",
              product_data: {
                name: `Okay Turtle · ${tierName} · 30-day access (pack of ${size})`,
                tax_code: "txcd_10000000", // services fournis par voie électronique
              },
            },
          },
        ],
        client_reference_id: order.publicId,
        metadata: { kind: CENTER_ORDER_KIND },
        payment_intent_data: { metadata: { kind: CENTER_ORDER_KIND, order: order.publicId } },
        customer_email: user.email,
        customer_creation: "always",
        billing_address_collection: "required",
        tax_id_collection: { enabled: true },
        invoice_creation: {
          enabled: true,
          invoice_data: { description: `${center.name} · ${size} × ${tierName}`, metadata: { kind: CENTER_ORDER_KIND, order: order.publicId } },
        },
        locale: locale as Stripe.Checkout.SessionCreateParams.Locale,
        success_url: returnUrl,
        cancel_url: `${appUrl()}/${locale}/center/buy`,
        ...(process.env.STRIPE_AUTOMATIC_TAX === "1" ? { automatic_tax: { enabled: true } } : {}),
      },
      { idempotencyKey: `checkout/center/${order.publicId}` },
    );
    if (!session.url) return { ok: false, reason: "error" };
    await db.update(schema.centerOrders).set({ stripeSessionId: session.id }).where(eq(schema.centerOrders.id, order.id));
    return { ok: true, url: session.url };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/**
 * Crédite un lot payé. Idempotent : seul un lot encore « pending » passe à « paid », et le mouvement de crédit
 * est écrit dans la même transaction. Retourne true si le lot vient d'être crédité.
 */
export async function fulfillCenterOrder(
  orderId: number,
  paid: { amountCents: number | null; currency: string | null; paymentIntentId: string | null; invoiceId: string | null },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const now = new Date();
    const [order] = await tx
      .update(schema.centerOrders)
      .set({
        status: "paid",
        paidAt: now,
        expiresAt: unitsExpireAt(now),
        amountCents: paid.amountCents,
        currency: paid.currency,
        stripePaymentIntentId: paid.paymentIntentId,
        stripeInvoiceId: paid.invoiceId,
      })
      .where(and(eq(schema.centerOrders.id, orderId), eq(schema.centerOrders.status, "pending")))
      .returning({ id: schema.centerOrders.id, centerId: schema.centerOrders.centerId, packSize: schema.centerOrders.packSize });
    if (!order) return false;
    await tx.insert(schema.centerUnitMovements).values({ centerId: order.centerId, orderId: order.id, kind: "credit", quantity: order.packSize });
    return true;
  });
}

/** Session Stripe d'un lot terminée : crédit si payée et si elle correspond bien au lot créé par le serveur. */
export async function handleCenterCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  if (session.payment_status === "unpaid" || !session.client_reference_id) return;
  const [order] = await db
    .select({ id: schema.centerOrders.id, publicId: schema.centerOrders.publicId })
    .from(schema.centerOrders)
    .where(and(eq(schema.centerOrders.publicId, session.client_reference_id), eq(schema.centerOrders.stripeSessionId, session.id)))
    .limit(1);
  if (!order) return;
  const intent = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  const invoice = typeof session.invoice === "string" ? session.invoice : (session.invoice?.id ?? null);
  const credited = await fulfillCenterOrder(order.id, { amountCents: session.amount_total, currency: session.currency, paymentIntentId: intent, invoiceId: invoice });
  if (!credited) return;
  await audit(null, "center.order.paid", `center-order:${order.publicId}`);
  // Paiement terminé après la fermeture de l'espace centre : les unités ne peuvent plus servir ni être remboursées
  // par le centre. L'admin rembourse à la main dans Stripe ; le webhook de remboursement ajuste alors le lot.
  const [center] = await db
    .select({ status: schema.diveCenters.status, name: schema.diveCenters.name, publicId: schema.diveCenters.publicId })
    .from(schema.centerOrders)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(eq(schema.centerOrders.id, order.id))
    .limit(1);
  if (center && center.status === "closed") {
    await audit(null, "center.order.paid-after-close", `center:${center.publicId} center-order:${order.publicId}`);
    await sendAdminCenterAlert(
      adminEmails(),
      "Okay Turtle : lot payé par un centre fermé",
      `Le centre « ${center.name} » a payé un lot après avoir fermé son espace. Rembourse ce paiement dans Stripe.`,
      `${appUrl()}/admin/centers/${center.publicId}`,
    ).catch(() => audit(null, "email.failed", "alerte lot payé par un centre fermé"));
  }
}

export async function markCenterCheckoutFailed(sessionId: string): Promise<void> {
  await db
    .update(schema.centerOrders)
    .set({ status: "failed" })
    .where(and(eq(schema.centerOrders.stripeSessionId, sessionId), eq(schema.centerOrders.status, "pending")));
}

export type CenterOrderRow = {
  publicId: string; tier: AccessTier; packSize: number; unitPriceCents: number; amountCents: number | null; currency: string | null;
  status: string; paidAt: Date | null; expiresAt: Date | null; used: number; refunding: number; refunded: number; remaining: number;
  expired: boolean; hasInvoice: boolean;
  refundable: number; refundUntil: Date | null; // unités remboursables maintenant, et jusqu'à quand (règle 34)
};

/** Lots payés du centre du compte connecté, du plus récent au plus ancien. */
export async function listMyCenterOrders(user: CurrentUser): Promise<CenterOrderRow[]> {
  const center = await getMyCenter(user.id);
  if (!center) return [];
  const rows = await db
    .select({
      publicId: schema.centerOrders.publicId, tier: schema.centerOrders.tier, packSize: schema.centerOrders.packSize,
      unitPriceCents: schema.centerOrders.unitPriceCents, amountCents: schema.centerOrders.amountCents, currency: schema.centerOrders.currency,
      status: schema.centerOrders.status, paidAt: schema.centerOrders.paidAt, expiresAt: schema.centerOrders.expiresAt,
      used: schema.centerOrders.unitsUsed, refunding: schema.centerOrders.unitsRefunding, refunded: schema.centerOrders.unitsRefunded,
      invoice: schema.centerOrders.stripeInvoiceId,
    })
    .from(schema.centerOrders)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(and(eq(schema.diveCenters.publicId, center.publicId), inArray(schema.centerOrders.status, ["paid", "disputed"])))
    .orderBy(desc(schema.centerOrders.paidAt))
    .limit(200);
  const now = Date.now();
  return rows.map((r) => {
    const expired = !!r.expiresAt && r.expiresAt.getTime() <= now;
    const left = r.packSize - r.used - r.refunding - r.refunded;
    return {
      publicId: r.publicId, tier: r.tier as AccessTier, packSize: r.packSize, unitPriceCents: r.unitPriceCents, amountCents: r.amountCents,
      currency: r.currency, status: r.status, paidAt: r.paidAt, expiresAt: r.expiresAt, used: r.used, refunding: r.refunding, refunded: r.refunded,
      remaining: expired || r.status !== "paid" ? 0 : left, expired, hasInvoice: !!r.invoice,
      refundable: refundableUnits({ ...r, unitsUsed: r.used, unitsRefunding: r.refunding, unitsRefunded: r.refunded }, now),
      refundUntil: r.paidAt ? new Date(r.paidAt.getTime() + REFUND_DAYS * 86_400_000) : null,
    };
  });
}

/** État d'un lot pour la page de retour. Seul le gérant du centre qui l'a acheté le voit. */
export async function getMyCenterOrderStatus(user: CurrentUser, orderPublicId: string): Promise<{ status: string; tier: string; packSize: number } | null> {
  const center = await getMyCenter(user.id);
  if (!center) return null;
  const [row] = await db
    .select({ status: schema.centerOrders.status, tier: schema.centerOrders.tier, packSize: schema.centerOrders.packSize })
    .from(schema.centerOrders)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(and(eq(schema.centerOrders.publicId, orderPublicId), eq(schema.diveCenters.publicId, center.publicId)))
    .limit(1);
  return row ?? null;
}

/** Adresse de la facture Stripe d'un lot, après contrôle que le lot appartient au centre du compte connecté. */
export async function getMyCenterInvoiceUrl(user: CurrentUser, orderPublicId: string): Promise<string | null> {
  const center = await getMyCenter(user.id);
  const client = stripe();
  if (!center || !client) return null;
  const [row] = await db
    .select({ invoice: schema.centerOrders.stripeInvoiceId })
    .from(schema.centerOrders)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(and(eq(schema.centerOrders.publicId, orderPublicId), eq(schema.diveCenters.publicId, center.publicId)))
    .limit(1);
  if (!row?.invoice) return null;
  try {
    const invoice = await client.invoices.retrieve(row.invoice);
    return invoice.hosted_invoice_url ?? null;
  } catch {
    return null;
  }
}
