// Règles de robots.txt. Sans « server-only », pour être testé directement (tests/unit.test.ts).
import { locales } from "./i18n/config";

// Pages privées, sous chaque langue. La page /login elle-même reste explorable : elle porte une balise noindex.
const PRIVATE = ["/attempt/", "/dashboard", "/account", "/history", "/checkout/", "/login/", "/center/", "/invite", "/welcome", "/practice", "/exam"];

/**
 * Chemins interdits aux robots. Une ligne par langue, sans joker : « /*\/exam » bloquait aussi
 * /en/guide/exam-day, car « * » couvre aussi les barres obliques.
 */
export function robotsDisallow(): string[] {
  return ["/admin", "/api/", ...locales.flatMap((l) => PRIVATE.map((p) => `/${l}${p}`))];
}
