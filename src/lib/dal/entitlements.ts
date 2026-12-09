import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { ACCESS_DAYS } from "../config";
import { effectiveStart, newAccessWindow, type AccessTier } from "../access-window";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type EntitlementSource = "purchase" | "center" | "admin";

/**
 * Seul point qui ouvre un droit d'accès : achat, accès offert par l'admin, unité d'un centre.
 * À appeler dans une transaction. Le verrou sur la ligne du compte empêche deux ouvertures simultanées
 * de partir de la même date de fin et de perdre des jours.
 * Un nouveau droit moniteur repousse les jours Divemaster encore à courir : aucun jour payé ne se perd.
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
  if (inserted[0] && input.tier === "instructor") {
    // Le moniteur couvre le Divemaster : les jours Divemaster qui restaient après le point de départ de ce nouveau
    // droit (accès Divemaster en cours, ou unité placée après un accès moniteur) seraient avalés par lui.
    // Ils reculent d'autant, pour rester à courir après le moniteur. revokeEntitlement fait le chemin inverse.
    const base = new Date(window.endsAt.getTime() - ACCESS_DAYS * 86_400_000);
    await tx.execute(sql`
      update entitlements
      set ends_at = ends_at + make_interval(days => ${ACCESS_DAYS})
      where user_id = ${input.userId} and tier = 'divemaster' and ends_at > ${base.toISOString()}
    `);
  }
  return inserted[0] ?? null;
}

/**
 * Retire un droit (achat remboursé ou contesté) et ramène d'autant les droits empilés après lui :
 * une prolongation du même palier, ou un accès Divemaster placé après un accès moniteur (règle 23 de docs/21).
 * Sans ce décalage, un accès offert ou acheté ensuite garderait les jours du droit retiré.
 * À appeler dans une transaction.
 */
export async function revokeEntitlement(tx: Tx, entitlementId: number): Promise<void> {
  const [ent] = await tx.select().from(schema.entitlements).where(eq(schema.entitlements.id, entitlementId)).limit(1);
  if (!ent) return;
  await tx.execute(sql`select id from users where id = ${ent.userId} for update`);
  await tx.delete(schema.entitlements).where(eq(schema.entitlements.id, ent.id));
  const now = Date.now();
  const start = Math.max(now, effectiveStart(ent.startsAt, ent.endsAt, ACCESS_DAYS).getTime());
  const remaining = ent.endsAt.getTime() - start;
  if (remaining <= 0) return;
  // Paliers qui s'empilaient après celui-ci : le même, et le Divemaster après un moniteur.
  const tiers = ent.tier === "instructor" ? ["instructor", "divemaster"] : [ent.tier];
  await tx.execute(sql`
    update entitlements
    set ends_at = greatest(ends_at - make_interval(secs => ${remaining / 1000}), starts_at)
    where user_id = ${ent.userId} and ends_at > ${ent.endsAt.toISOString()} and tier in (${sql.join(tiers.map((t) => sql`${t}`), sql`, `)})
  `);
}
