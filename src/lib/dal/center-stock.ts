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
 * `pending` (invitations en attente) arrive avec les invitations ; il vaut 0 tant qu'elles n'existent pas.
 */
export async function getCenterStock(centerId: number, tx?: Tx): Promise<CenterStock> {
  const runner = tx ?? db;
  const rows = await runner.execute<{ tier: string; stock: number; next_expiry: Date | null }>(sql`
    select tier,
           coalesce(sum(pack_size - units_used - units_refunding - units_refunded), 0)::int as stock,
           min(expires_at) filter (where pack_size - units_used - units_refunding - units_refunded > 0) as next_expiry
    from center_orders
    where center_id = ${centerId} and status = 'paid' and expires_at > now()
    group by tier
  `);
  const result: CenterStock = { divemaster: empty(), instructor: empty() };
  for (const r of rows) {
    if (r.tier !== "divemaster" && r.tier !== "instructor") continue;
    const stock = Number(r.stock);
    result[r.tier] = { stock, pending: 0, available: stock, nextExpiry: r.next_expiry ? new Date(r.next_expiry) : null };
  }
  return result;
}
