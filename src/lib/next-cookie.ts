// Destination après connexion, posée avant d'envoyer un visiteur se connecter.
// Le cookie ne porte qu'une valeur d'une forme fixe, jamais une adresse : pas de redirection ouverte.
//   "center"            : espace centre
//   "invite:<publicId>" : page d'une invitation, pour l'ajouter au compte une fois connecté
export const NEXT_COOKIE = "ot_next";

export type NextTarget = { kind: "center" } | { kind: "invite"; id: string };

const PUBLIC_ID = /^[A-Za-z0-9_-]{16,32}$/;

export function parseNextTarget(value: string | undefined): NextTarget | null {
  if (value === "center") return { kind: "center" };
  if (value?.startsWith("invite:")) {
    const id = value.slice("invite:".length);
    if (PUBLIC_ID.test(id)) return { kind: "invite", id };
  }
  return null;
}

export function nextTargetPath(target: NextTarget, locale: string): string {
  return target.kind === "center" ? `/${locale}/center` : `/${locale}/invite?id=${target.id}`;
}
