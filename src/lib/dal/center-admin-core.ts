import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { audit } from "../audit";
import { unitsExpireAt } from "../center-offers";
import type { AccessTier } from "../access-window";
import { newPublicId } from "../ids";
import { lockCenter } from "./center-stock";

// Cœurs des fonctions d'administration des centres, sans lecture de session : testables hors d'une requête.
// Ne pas appeler depuis une action : passer par admin-centers.ts, qui vérifie le rôle admin.

export const MAX_GIFT_UNITS = 500;

/** Cœur de giftUnits, sans lecture de session : appelé après requireAdmin, et par les tests. */
export async function applyGift(adminId: number, centerPublicId: string, tier: AccessTier, quantity: number, reason: string): Promise<boolean> {
  const admin = { id: adminId };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_GIFT_UNITS || !reason.trim()) return false;
  const lot = await db.transaction(async (tx) => {
    const [center] = await tx.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.publicId, centerPublicId)).limit(1);
    if (!center) return null;
    const locked = await lockCenter(tx, center.id);
    if (!locked || (locked.status !== "approved" && locked.status !== "suspended")) return null;
    const now = new Date();
    const [order] = await tx
      .insert(schema.centerOrders)
      .values({
        publicId: newPublicId(), centerId: center.id, tier, packSize: quantity, unitPriceCents: 0, amountCents: 0, currency: "eur",
        status: "paid", paidAt: now, expiresAt: unitsExpireAt(now),
      })
      .returning({ id: schema.centerOrders.id, publicId: schema.centerOrders.publicId });
    await tx.insert(schema.centerUnitMovements).values({ centerId: center.id, orderId: order.id, kind: "gift", quantity, actorUserId: admin.id });
    return order;
  });
  if (!lot) return false;
  await audit(admin.id, "center.gift", `center:${centerPublicId} lot:${lot.publicId} ${quantity}×${tier} motif: ${reason.trim().slice(0, 300)}`);
  return true;
}

/** Calcul des indicateurs, sans lecture de session : appelé après requireAdmin, et par les tests. */
export async function computeCenterIndicators() {
  const one = async <T>(q: ReturnType<typeof sql>) => (await db.execute<T & Record<string, unknown>>(q))[0];
  const [centers, byCountry, packs, invites, delay, lost, rebuy, sharing, conversion] = await Promise.all([
    one<{ total: number; approved: number; buyers: number }>(sql`
      select count(*)::int as total,
             count(*) filter (where status = 'approved')::int as approved,
             count(*) filter (where exists (select 1 from center_orders o where o.center_id = c.id and o.status = 'paid' and o.amount_cents > o.amount_refunded_cents))::int as buyers
      from dive_centers c
    `),
    db.execute<{ country: string; total: number; approved: number; buyers: number }>(sql`
      select country, count(*)::int as total, count(*) filter (where status = 'approved')::int as approved,
             count(*) filter (where exists (select 1 from center_orders o where o.center_id = c.id and o.status = 'paid' and o.amount_cents > o.amount_refunded_cents))::int as buyers
      from dive_centers c group by country order by total desc, country limit 50
    `),
    db.execute<{ tier: string; pack_size: number; n: number; revenue: number }>(sql`
      select tier, pack_size, count(*)::int as n, coalesce(sum(amount_cents - amount_refunded_cents), 0)::int as revenue
      from center_orders where status = 'paid' and amount_cents > 0
      group by tier, pack_size order by tier, pack_size
    `),
    one<{ sent: number; activated: number }>(sql`
      select count(*) filter (where status <> 'failed')::int as sent, count(*) filter (where status = 'activated')::int as activated from center_invitations
    `),
    one<{ hours: number | null }>(sql`
      select percentile_cont(0.5) within group (order by extract(epoch from activated_at - sent_at) / 3600) as hours
      from center_invitations where status = 'activated' and activated_at is not null
    `),
    db.execute<{ month: string; units: number }>(sql`
      select to_char(o.expires_at, 'YYYY-MM') as month, coalesce(sum(-m.quantity), 0)::int as units
      from center_unit_movements m join center_orders o on o.id = m.order_id
      where m.kind = 'expiry' group by 1 order by 1 desc limit 24
    `),
    one<{ one: number; two: number }>(sql`
      select count(*) filter (where n >= 1)::int as one, count(*) filter (where n >= 2)::int as two from (
        select center_id, count(*) as n from center_orders where status = 'paid' and amount_cents > amount_refunded_cents group by center_id
      ) x
    `),
    one<{ students: number; sharing: number }>(sql`
      select count(distinct user_id)::int as students,
             count(distinct user_id) filter (where share_consent_at is not null and share_revoked_at is null)::int as sharing
      from center_students
    `),
    one<{ students: number; buyers: number }>(sql`
      select count(*)::int as students,
             count(*) filter (where exists (
               select 1 from orders o where o.user_id = s.user_id and o.status = 'paid' and o.paid_at > s.first_at
             ))::int as buyers
      from (select user_id, min(created_at) as first_at from center_students group by user_id) s
    `),
  ]);
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
  return {
    centers: { total: Number(centers.total), approved: Number(centers.approved), buyers: Number(centers.buyers) },
    byCountry: byCountry.map((r) => ({ country: r.country, total: Number(r.total), approved: Number(r.approved), buyers: Number(r.buyers) })),
    packs: packs.map((r) => ({ tier: r.tier as AccessTier, packSize: Number(r.pack_size), count: Number(r.n), revenueCents: Number(r.revenue) })),
    activation: { sent: Number(invites.sent), activated: Number(invites.activated), rate: pct(Number(invites.activated), Number(invites.sent)) },
    medianActivationHours: delay.hours === null ? null : Math.round(Number(delay.hours) * 10) / 10,
    lostUnits: lost.map((r) => ({ month: r.month, units: Number(r.units) })),
    rebuy: { buyers: Number(rebuy.one), repeat: Number(rebuy.two), rate: pct(Number(rebuy.two), Number(rebuy.one)) },
    sharing: { students: Number(sharing.students), sharing: Number(sharing.sharing), rate: pct(Number(sharing.sharing), Number(sharing.students)) },
    conversion: { students: Number(conversion.students), buyers: Number(conversion.buyers), rate: pct(Number(conversion.buyers), Number(conversion.students)) },
  };
}
