// Liste d'adresses collée par un centre pour inviter ses élèves (règle 7 de docs/21).
// Fonction pure, sans « server-only » : testée en unitaire.

import { z } from "zod";
import { canonicalEmail } from "./canonical-email";

/** Au plus 100 adresses par envoi : c'est aussi la taille d'un envoi groupé chez Resend. */
export const MAX_INVITES_PER_SEND = 100;

export type InviteRejection = "invalid" | "duplicate" | "self";
export type ParsedInviteList = {
  valid: { email: string; canonical: string }[];
  rejected: { email: string; reason: InviteRejection }[];
  tooMany: boolean;
};

const emailSchema = z.email().max(254);

/**
 * Une adresse par ligne ; virgules et points-virgules acceptés aussi, comme dans un copier-coller de tableur.
 * Les doublons se comparent sur l'adresse canonique (alias « +xxx », points Gmail).
 */
export function parseInviteList(raw: string, managerEmail: string): ParsedInviteList {
  const items = raw
    .split(/[\n\r,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const self = canonicalEmail(managerEmail);
  const seen = new Set<string>();
  const result: ParsedInviteList = { valid: [], rejected: [], tooMany: false };
  for (const email of items) {
    if (!emailSchema.safeParse(email).success) {
      result.rejected.push({ email: email.slice(0, 254), reason: "invalid" });
      continue;
    }
    const canonical = canonicalEmail(email);
    if (canonical === self) result.rejected.push({ email, reason: "self" });
    else if (seen.has(canonical)) result.rejected.push({ email, reason: "duplicate" });
    else {
      seen.add(canonical);
      result.valid.push({ email, canonical });
    }
  }
  result.tooMany = result.valid.length > MAX_INVITES_PER_SEND;
  return result;
}
