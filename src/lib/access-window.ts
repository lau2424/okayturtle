// Calcul de la période couverte par un nouveau droit d'accès.
// Fonction pure, sans base ni « server-only » : testée en unitaire (tests/unit.test.ts).

export type AccessTier = "divemaster" | "instructor";

const DAY_MS = 86_400_000;

/** Paliers dont un droit en cours couvre déjà le palier demandé. Le palier moniteur inclut le Divemaster. */
export function coveringTiers(tier: AccessTier): AccessTier[] {
  return tier === "divemaster" ? ["divemaster", "instructor"] : ["instructor"];
}

/**
 * Nouveau droit de `days` jours au palier `tier`.
 * Les jours s'ajoutent à la fin du plus long droit qui couvre déjà ce palier, pour ne jamais se perdre
 * pendant un accès en cours : une unité Divemaster reçue pendant un accès moniteur commence à la fin de celui-ci.
 * Le droit démarre toujours maintenant : les périodes se chevauchent, et l'accès affiché reste continu.
 */
export function newAccessWindow(
  now: Date,
  tier: AccessTier,
  existing: ReadonlyArray<{ tier: string; endsAt: Date }>,
  days: number,
): { startsAt: Date; endsAt: Date } {
  const covering = coveringTiers(tier) as string[];
  let base = now.getTime();
  for (const e of existing) {
    if (covering.includes(e.tier) && e.endsAt.getTime() > base) base = e.endsAt.getTime();
  }
  return { startsAt: now, endsAt: new Date(base + days * DAY_MS) };
}

/**
 * Début effectif d'un droit, pour l'affichage. Un droit est enregistré de sa date d'ouverture jusqu'à
 * « fin des accès qui le couvraient déjà + days » : ses jours à lui sont les `days` derniers.
 * Exemple : Divemaster offert pendant un accès moniteur, il commence à la fin du moniteur.
 */
export function effectiveStart(startsAt: Date, endsAt: Date, days: number): Date {
  const lastDays = new Date(endsAt.getTime() - days * DAY_MS);
  return lastDays > startsAt ? lastDays : startsAt;
}
