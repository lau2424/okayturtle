// Grille des lots vendus aux centres de plongée (docs/21-offre-centres.md, « Grille de prix »).
// Fonction pure, sans « server-only » : testée en unitaire. Prix hors taxe, en centimes d'euro.

import type { AccessTier } from "./access-window";

export const PACK_SIZES = [1, 10, 30, 50, 100] as const;
export type PackSize = (typeof PACK_SIZES)[number];

/** Remise par rapport au prix public, en pour cent. */
export const PACK_DISCOUNT_PERCENT: Record<PackSize, number> = { 1: 0, 10: 15, 30: 25, 50: 30, 100: 40 };

/** Prix public d'une unité, hors taxe pour les centres. Le même nombre que le prix TTC payé par un candidat. */
export const CENTER_PUBLIC_UNIT_CENTS: Record<AccessTier, number> = { divemaster: 1900, instructor: 2900 };

/** Durée de validité d'une unité achetée, en mois après le paiement. */
export const CENTER_UNIT_VALIDITY_MONTHS = 12;

export const CENTER_CURRENCY = "eur";

export function isPackSize(n: number): n is PackSize {
  return (PACK_SIZES as readonly number[]).includes(n);
}

/** Prix d'une unité dans un lot. Calcul en entiers : pas d'arrondi flottant. */
export function unitPriceCents(tier: AccessTier, size: PackSize): number {
  return Math.round((CENTER_PUBLIC_UNIT_CENTS[tier] * (100 - PACK_DISCOUNT_PERCENT[size])) / 100);
}

export function packTotalCents(tier: AccessTier, size: PackSize): number {
  return unitPriceCents(tier, size) * size;
}

/** Date d'expiration des unités d'un lot payé à `paidAt` : même jour, 12 mois plus tard (fin de mois ramenée au dernier jour). */
export function unitsExpireAt(paidAt: Date): Date {
  const d = new Date(paidAt.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + CENTER_UNIT_VALIDITY_MONTHS);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}
