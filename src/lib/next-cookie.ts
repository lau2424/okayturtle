// Destination après connexion, posée avant d'envoyer un visiteur se connecter.
// Le cookie ne porte qu'une valeur fixe de cette liste, jamais une adresse : pas de redirection ouverte.
export const NEXT_COOKIE = "ot_next";
export const NEXT_TARGETS = ["center"] as const;
export type NextTarget = (typeof NEXT_TARGETS)[number];

export function parseNextTarget(value: string | undefined): NextTarget | null {
  return (NEXT_TARGETS as readonly string[]).includes(value ?? "") ? (value as NextTarget) : null;
}
