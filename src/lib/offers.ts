import "server-only";
import type { Tier } from "./dal/catalog";

// Montants affichés. Le montant réellement facturé vient du prix Stripe choisi côté serveur.
export const OFFERS: Record<Tier, { amountCents: number; currency: "EUR" }> = {
  divemaster: { amountCents: 1900, currency: "EUR" },
  instructor: { amountCents: 2900, currency: "EUR" },
};

/** Identifiant de prix Stripe : choisi par le serveur, jamais reçu du navigateur. */
export function stripePriceId(tier: Tier, kind: "purchase" | "extension"): string | null {
  const map = {
    "divemaster:purchase": process.env.STRIPE_PRICE_DIVEMASTER,
    "instructor:purchase": process.env.STRIPE_PRICE_INSTRUCTOR,
    "divemaster:extension": process.env.STRIPE_PRICE_DIVEMASTER_EXTENSION,
    "instructor:extension": process.env.STRIPE_PRICE_INSTRUCTOR_EXTENSION,
  } as const;
  return map[`${tier}:${kind}`] || null;
}
