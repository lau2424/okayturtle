import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";
import { translatedLocales } from "@/lib/i18n/config";
import { GUIDE_SLUGS } from "@/lib/guide";

// Seules les langues réellement traduites sont déclarées : les autres afficheraient
// la même page en anglais, ce qu'un moteur de recherche lit comme du contenu dupliqué.
const PAGES = [
  "", "/start", "/pricing", "/guide", "/legal/terms", "/legal/privacy", "/legal/imprint", "/legal/centers", "/center",
  ...GUIDE_SLUGS.map((slug) => `/guide/${slug}`),
];

// Rendu à la demande : l'adresse du site vient de l'environnement du serveur, pas de celui du build.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return PAGES.flatMap((page) =>
    translatedLocales.map((locale) => ({
      url: `${base}/${locale}${page}`,
      changeFrequency: "weekly" as const,
      priority: page === "" ? 1 : 0.6,
      alternates: { languages: Object.fromEntries(translatedLocales.map((l) => [l, `${base}/${l}${page}`])) },
    })),
  );
}
