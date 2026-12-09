import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "../db";
import { appUrl } from "../config";
import { audit } from "../audit";
import { sendCenterDecisionEmail } from "../email";
import type { CenterStatus } from "./centers";

// Décisions sur les espaces centre, sans lecture de session : testables hors d'une requête.
// Ne pas appeler depuis une action : passer par decideCenter (admin-centers.ts), qui vérifie le rôle admin.

export type CenterDecision = "approve" | "refuse" | "suspend" | "reactivate";

// Changements d'état permis. Un centre fermé ne bouge plus.
const TRANSITIONS: Record<CenterDecision, { from: CenterStatus[]; to: CenterStatus; mail: "approved" | "refused" | "suspended" | null }> = {
  approve: { from: ["pending", "refused"], to: "approved", mail: "approved" },
  refuse: { from: ["pending"], to: "refused", mail: "refused" },
  suspend: { from: ["approved"], to: "suspended", mail: "suspended" },
  reactivate: { from: ["suspended"], to: "approved", mail: "approved" },
};

/** Cœur de la décision, sans lecture de session : appelé par decideCenter après requireAdmin, et par les tests. */
export async function applyCenterDecision(actorUserId: number, centerPublicId: string, decision: CenterDecision, note: string): Promise<boolean> {
  const t = TRANSITIONS[decision];
  // Un refus ou une suspension se motive : le gérant voit le motif.
  if ((decision === "refuse" || decision === "suspend") && !note) return false;
  // Un centre dont le gérant est bloqué ne se rouvre pas : il faut d'abord débloquer le compte.
  if (decision === "approve" || decision === "reactivate") {
    const [row] = await db
      .select({ blocked: schema.users.blocked })
      .from(schema.diveCenters)
      .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
      .where(eq(schema.diveCenters.publicId, centerPublicId))
      .limit(1);
    if (!row || row.blocked) return false;
  }
  const [center] = await db
    .update(schema.diveCenters)
    .set({ status: t.to, reviewNote: note || null, reviewedAt: new Date() })
    .where(and(eq(schema.diveCenters.publicId, centerPublicId), inArray(schema.diveCenters.status, t.from)))
    .returning({ id: schema.diveCenters.id, name: schema.diveCenters.name, managerUserId: schema.diveCenters.managerUserId });
  if (!center) return false;
  await audit(actorUserId, `center.${decision}`, `center:${centerPublicId}`);

  if (t.mail) {
    const [manager] = await db
      .select({ email: schema.users.email, locale: schema.users.locale, blocked: schema.users.blocked })
      .from(schema.users)
      .where(eq(schema.users.id, center.managerUserId))
      .limit(1);
    if (manager && !manager.blocked) {
      const locale = manager.locale === "fr" ? "fr" : "en";
      await sendCenterDecisionEmail(manager.email, locale, t.mail, center.name, note || null, `${appUrl()}/${locale}/center`).catch(() =>
        audit(null, "email.failed", "décision sur un espace centre"),
      );
    }
  }
  return true;
}

/**
 * Bloquer le compte d'un gérant suspend son centre validé (règle 41). Appelé par setUserBlocked.
 * Un centre en attente reste en attente : le suspendre permettrait ensuite de le « réactiver », donc de le valider
 * sans examen. La validation, elle, est refusée tant que le compte est bloqué.
 */
export async function suspendCentersOfBlockedUser(userId: number): Promise<void> {
  const suspended = await db
    .update(schema.diveCenters)
    .set({ status: "suspended", reviewNote: "Compte du gérant bloqué", reviewedAt: new Date() })
    .where(and(eq(schema.diveCenters.managerUserId, userId), eq(schema.diveCenters.status, "approved")))
    .returning({ publicId: schema.diveCenters.publicId });
  for (const c of suspended) await audit(null, "center.suspend", `center:${c.publicId} gérant bloqué`);
}
