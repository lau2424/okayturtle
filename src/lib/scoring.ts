/** Pourcentage entier, arrondi au plus proche. 0 si aucun élément. */
export function percent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export function isPassed(correct: number, total: number, passPercent: number): boolean {
  return percent(correct, total) >= passPercent;
}
