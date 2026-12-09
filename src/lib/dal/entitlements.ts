import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { ACCESS_DAYS } from "../config";
import { newAccessWindow, type AccessTier } from "../access-window";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type EntitlementSource = "purchase" | "center" | "admin";

/**
 * Seul point qui ouvre un droit d'accès : achat, accès offert par l'admin, unité d'un centre.
 * À appeler dans une transaction. Le verrou sur la ligne du compte empêche deux ouvertures simultanées
 * de partir de la même date de fin et de perdre des jours.
 * Retourne null si le droit existe déjà (contrainte unique sur la commande) : l'appel est idempotent.
 */
export async function openEntitlement(
  tx: Tx,
  input: {
    userId: number;
    tier: AccessTier;
    source: EntitlementSource;
    orderId?: number | null;
    centerOrderId?: number | null;
    centerInvitationId?: number | null;
  },
): Promise<{ id: number; endsAt: Date } | null> {
  await tx.execute(sql`select id from users where id = ${input.userId} for update`);
  const now = new Date();
  const current = await tx
    .select({ tier: schema.entitlements.tier, endsAt: schema.entitlements.endsAt })
    .from(schema.entitlements)
    .where(and(eq(schema.entitlements.userId, input.userId), gt(schema.entitlements.endsAt, now)));
  const window = newAccessWindow(now, input.tier, current, ACCESS_DAYS);
  const inserted = await tx
    .insert(schema.entitlements)
    .values({
      userId: input.userId,
      tier: input.tier,
      source: input.source,
      startsAt: window.startsAt,
      endsAt: window.endsAt,
      orderId: input.orderId ?? null,
      centerOrderId: input.centerOrderId ?? null,
      centerInvitationId: input.centerInvitationId ?? null,
    })
    .onConflictDoNothing()
    .returning({ id: schema.entitlements.id, endsAt: schema.entitlements.endsAt });
  return inserted[0] ?? null;
}
