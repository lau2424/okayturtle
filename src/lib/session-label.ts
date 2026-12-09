type Labels = {
  history: { exam: string; practice: string };
  dash: { mistakes: string };
  session: { theory: string };
  domains: Record<string, string>;
};

/** Type d'une séance tel qu'on l'annonce au candidat : « Revoir mes erreurs », « Entraînement · Physique », « Examen blanc »… */
export function sessionKindLabel(t: Labels, kind: string, domainCode: string | null): string {
  if (kind === "exam") return t.history.exam;
  if (kind === "mistakes") return t.dash.mistakes;
  return `${t.history.practice} · ${domainCode ? (t.domains[domainCode] ?? domainCode) : t.session.theory}`;
}
