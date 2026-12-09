import "server-only";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "../db";
import { requireAdmin } from "./auth";
import type { CenterStatus } from "./centers";
import { applyCenterDecision, type CenterDecision } from "./center-decisions";

export type { CenterDecision };

// Administration des espaces centre. Les fonctions appelées par les actions vérifient elles-mêmes le rôle admin.

export const CENTER_STATUSES: CenterStatus[] = ["pending", "approved", "refused", "suspended", "closed"];

export async function listCenters(status: CenterStatus | null) {
  await requireAdmin();
  return db
    .select({
      publicId: schema.diveCenters.publicId,
      name: schema.diveCenters.name,
      country: schema.diveCenters.country,
      vatNumber: schema.diveCenters.vatNumber,
      website: schema.diveCenters.website,
      status: schema.diveCenters.status,
      reviewNote: schema.diveCenters.reviewNote,
      createdAt: schema.diveCenters.createdAt,
      managerEmail: schema.users.email,
      managerBlocked: schema.users.blocked,
    })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(status ? eq(schema.diveCenters.status, status) : undefined)
    .orderBy(desc(schema.diveCenters.createdAt))
    .limit(500);
}

/**
 * Décision de l'admin. La mise à jour vérifie l'état de départ dans la même requête :
 * deux décisions simultanées ne s'écrasent pas. Retourne false si le changement n'est pas permis.
 */
export async function decideCenter(centerPublicId: string, decision: CenterDecision, note: string): Promise<boolean> {
  const admin = await requireAdmin();
  return applyCenterDecision(admin.id, centerPublicId, decision, note);
}

