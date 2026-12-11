import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";
import { defaultLocale, translatedLocales } from "@/lib/i18n/config";
import { GUIDE_SLUGS, GUIDE_UPDATED } from "@/lib/guide/catalog";
import { LEGAL_DOCS } from "@/lib/legal";
import { listFederations } from "@/lib/dal/catalog";

// Seules les langues réellement traduites sont déclarées : les autres afficheraient
// la même page en anglais, ce qu'un moteur de recherche lit comme du contenu dupliqué.
const PAGES: { path: string; lastModified?: string }[] = [
  { path: "" }, { path: "/start" }, { path: "/sample-questions" }, { path: "/news" }, { path: "/pricing" }, { path: "/center" },
  { path: "/guide", lastModified: GUIDE_UPDATED },
  ...GUIDE_SLUGS.map((slug) => ({ path: `/guide/${slug}`, lastModified: GUIDE_UPDATED })),
];

// Rendu à la demande : l'adresse du site vient de l'environnement du serveur, pas de celui du build.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  // Une page par fédération, puis une par palier (chaque fédération a un niveau par palier).
  // Base de données injoignable : le reste du sitemap est servi quand même.
  const federations = await listFederations().catch(() => []);
  const pages = [
    ...PAGES,
    ...federations.flatMap((f) => ["", "/divemaster", "/instructor"].map((tier) => ({ path: `/start/${f.code}${tier}`, lastModified: undefined }))),
  ];
  const translated = pages.flatMap(({ path, lastModified }) =>
    translatedLocales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      ...(lastModified ? { lastModified } : {}),
      alternates: {
        languages: {
          ...Object.fromEntries(translatedLocales.map((l) => [l, `${base}/${l}${path}`])),
          "x-default": `${base}/${defaultLocale}${path}`,
        },
      },
    })),
  );
  // Textes légaux : en anglais seulement (décision 024), donc une seule adresse par texte.
  const legal = LEGAL_DOCS.map((doc) => ({ url: `${base}/${defaultLocale}/legal/${doc}` }));
  return [...translated, ...legal];
}
