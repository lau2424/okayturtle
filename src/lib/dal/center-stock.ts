import "server-only";
import { sql } from "drizzle-orm";
import { db } from "../db";
import type { AccessTier } from "../access-window";
import type { Tx } from "./entitlements";

// Stock d'un centre, calculé à partir des dates et des compteurs des lots (règle 6 de docs/21) :
// un retard de la tâche planifiée ne fausse jamais le stock.

export type TierStock = { stock: number; pending: number; available: number; nextExpiry: Date | null };
export type CenterStock = Record<AccessTier, TierStock>;

const empty = (): TierStock => ({ stock: 0, pending: 0, available: 0, nextExpiry: null });

/**
 * Stock par palier : unités payées, ni utilisées, ni en cours de remboursement, ni remboursées, dans un lot non expiré.
 * `pending` : invitations en attente et non expirées. `available` = stock − pending : ce que le centre peut encore inviter.
 * Dans une transaction qui modifie le stock, verrouiller d'abord le centre (lockCenter).
 */
export async function getCenterStock(centerId: number, tx?: Tx): Promise<CenterStock> {
  const runner = tx ?? db;
  const rows = await runner.execute<{ tier: string; stock: number; next_expiry: Date | null }>(sql`
    select tier,
           coalesce(sum(pack_size - units_used - units_refunding - units_refunded), 0)::int as stock,
           min(expires_at) filter (where pack_size - units_used - units_refunding - units_refunded > 0) as next_expiry
    from center_orders
    where center_id = ${centerId} and status = 'paid' and expires_at > now()
      -- Un centre fermé n'a plus de stock : ses unités sont perdues (règle 43).
      and not exists (select 1 from dive_centers c where c.id = center_orders.center_id and c.status = 'closed')
    group by tier
  `);
  const pendingRows = await runner.execute<{ tier: string; n: number }>(sql`
    select tier, count(*)::int as n from center_invitations
    where center_id = ${centerId} and status = 'pending' and expires_at > now()
    group by tier
  `);
  const result: CenterStock = { divemaster: empty(), instructor: empty() };
  for (const r of rows) {
    if (r.tier !== "divemaster" && r.tier !== "instructor") continue;
    result[r.tier].stock = Number(r.stock);
    result[r.tier].nextExpiry = r.next_expiry ? new Date(r.next_expiry) : null;
  }
  for (const r of pendingRows) {
    if (r.tier !== "divemaster" && r.tier !== "instructor") continue;
    result[r.tier].pending = Number(r.n);
  }
  for (const t of ["divemaster", "instructor"] as const) result[t].available = Math.max(0, result[t].stock - result[t].pending);
  return result;
}

/** Verrou sur la ligne du centre : sérialise tout ce qui lit puis modifie son stock ou ses invitations. */
export async function lockCenter(tx: Tx, centerId: number): Promise<{ status: string; name: string; publicId: string } | null> {
  const rows = await tx.execute<{ status: string; name: string; public_id: string }>(sql`select status, name, public_id from dive_centers where id = ${centerId} for update`);
  const r = rows[0];
  return r ? { status: r.status, name: r.name, publicId: r.public_id } : null;
}

/**
 * Quand le stock d'un palier passe sous le nombre d'invitations en attente (lot expiré, remboursé ou contesté),
 * les invitations en attente les plus récentes sont annulées jusqu'à revenir à zéro (règles 4, 37 et 39).
 * À appeler dans une transaction, après lockCenter. Retourne les adresses annulées, pour prévenir le centre.
 */
export async function cancelExcessInvitations(tx: Tx, centerId: number, tier: AccessTier): Promise<string[]> {
  const st = (await getCenterStock(centerId, tx))[tier];
  const excess = st.pending - st.stock;
  if (excess <= 0) return [];
  const rows = await tx.execute<{ email: string }>(sql`
    update center_invitations set status = 'cancelled'
    where id in (
      select id from center_invitations
      where center_id = ${centerId} and tier = ${tier} and status = 'pending' and expires_at > now()
      order by sent_at desc, id desc
      limit ${excess}
    )
    returning email
  `);
  return rows.map((r) => r.email);
}

/**
 * Prend une unité dans le lot du palier qui expire le plus tôt (règle 3) et l'inscrit au journal.
 * À appeler dans une transaction, après lockCenter. Retourne le lot débité, ou null s'il n'y a plus de stock.
 */
export async function takeUnit(
  tx: Tx,
  input: { centerId: number; tier: AccessTier; kind: "activation" | "extension"; userId: number; actorUserId: number | null; invitationId: number | null },
): Promise<number | null> {
  const lots = await tx.execute<{ id: number }>(sql`
    select id from center_orders
    where center_id = ${input.centerId} and tier = ${input.tier} and status = 'paid' and expires_at > now()
      and pack_size - units_used - units_refunding - units_refunded > 0
    order by expires_at asc, id asc
    limit 1
    for update
  `);
  const lot = lots[0];
  if (!lot) return null;
  const lotId = Number(lot.id);
  await tx.execute(sql`update center_orders set units_used = units_used + 1 where id = ${lotId}`);
  await tx.execute(sql`
    insert into center_unit_movements (center_id, order_id, kind, quantity, user_id, actor_user_id, invitation_id)
    values (${input.centerId}, ${lotId}, ${input.kind}, -1, ${input.userId}, ${input.actorUserId}, ${input.invitationId})
  `);
  return lotId;
}
