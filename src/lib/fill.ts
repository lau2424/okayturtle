/**
 * Remplit les « {clé} » d'un texte en une seule passe.
 * - Une valeur n'est jamais interprétée : « $& » ou « $' » dans un nom de centre restent tels quels
 *   (String.replace avec une chaîne les traiterait comme des motifs de remplacement).
 * - Une valeur qui contient elle-même « {tier} » n'est pas remplie à son tour.
 * Une clé absente de `values` est laissée telle quelle.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : whole));
}
