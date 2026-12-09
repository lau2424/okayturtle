// Fichier sans dépendance serveur : les scripts de données l'importent aussi.
// Examen blanc : même format pour toutes les fédérations (décidé par le porteur du projet le 2026-12-09).
export const EXAM_QUESTIONS = 50;
export const EXAM_MINUTES = 60;
export const EXAM_PASS_PERCENT = 75;
/**
 * Répartit les questions d'un examen blanc à parts égales entre ses domaines.
 * Le reste de la division va aux premiers domaines de la liste : 50 questions sur 6 domaines font 9, 9, 8, 8, 8, 8.
 */
export function splitExamQuestions(domainCount: number, total: number = EXAM_QUESTIONS): number[] {
  if (domainCount <= 0) return [];
  const base = Math.floor(total / domainCount);
  return Array.from({ length: domainCount }, (_, i) => base + (i < total % domainCount ? 1 : 0));
}
