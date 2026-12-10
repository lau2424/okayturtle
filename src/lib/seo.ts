import "server-only";
import { appUrl } from "./config";
import type { Locale } from "./i18n/config";

/** Image de partage par défaut (1200 × 630), générée par scripts/make-og.mjs. Sous /icons/ : le proxy n'y touche pas. */
export const OG_IMAGE = { url: "/icons/og.png", width: 1200, height: 630, alt: "Okay Turtle" };

/** Valeur og:locale des langues traduites. */
export function ogLocale(lang: Locale): string {
  return lang === "fr" ? "fr_FR" : "en_US";
}

/** Adresse absolue d'un chemin du site. */
export function absoluteUrl(path: string): string {
  return `${appUrl()}${path}`;
}

/** Éditeur, tel que décrit dans les données structurées. Aucun fait inventé : nom, adresse du site, logo. */
export function publisherLd() {
  return {
    "@type": "Organization",
    "@id": absoluteUrl("/#organization"),
    name: "Okay Turtle",
    url: appUrl(),
    logo: { "@type": "ImageObject", url: absoluteUrl("/icons/icon-512.png"), width: 512, height: 512 },
  };
}

/**
 * Données structurées sérialisées pour une balise <script type="application/ld+json">.
 * Le caractère « < » est échappé, comme le recommande la documentation de Next.js.
 */
export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
}
