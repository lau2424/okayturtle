// Catalogue du guide : ordre des articles, photos et leurs crédits, temps de lecture.
// Sans « server-only » ni import d'image, pour être testé directement (tests/guide.test.ts).
import type { ArticleText, GuideImageKey } from "./types";

export type ImageCredit = { author: string; license: string; licenseUrl: string | null; sourceUrl: string };

// Photos libres trouvées sur Wikimedia Commons, recadrées en 16:9.
// Domaine public ou licence Creative Commons : l'auteur et la licence sont affichés sous chaque photo.
export const IMAGE_CREDITS: Record<GuideImageKey, ImageCredit> = {
  method: {
    author: "NOAA Fisheries / Jeff Milisen",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NOAA_diver_over_reef_north_coast_Tutuila_2023.png",
  },
  federations: {
    author: "Ryan Lackey",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_group_of_scuba_divers_at_the_Similan_Islands.jpg",
  },
  "rec-tec": {
    author: "D. Kesling / NOAA",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:TechDiving_NOAA.jpg",
  },
  guide: {
    author: "Olivier Dugornay (Ifremer)",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Plongeurs_au_palier_de_d%C3%A9compression_(Ifremer_00560-67190_-_21870).jpg",
  },
  instructor: {
    author: "Lance Cpl. Jerrick J. Griffin / DVIDS",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Retired_Marine_Teaches_Scuba_Diving_Lessons_DVIDS187529.jpg",
  },
  physics: {
    author: "Peter Southwood",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Bubbles_of_exhaled_gas_above_a_scuba_diver_P8210241.jpg",
  },
  physiology: {
    author: "U.S. Navy",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sailors_complete_a_decompression_stop_during_a_training_dive._(33834889264).jpg",
  },
  nitrox: {
    author: "Eli Duke",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Nitrox_cylinders_on_a_dive_boat,_Koh_Tao,_Thailand.jpg",
  },
  calculations: {
    author: "Peter Southwood",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Dive_computer_display_suggesting_gas_switch_to_a_preloaded_decompression_gas_P8070327.jpg",
  },
  "exam-day": {
    author: "Capt. Sarah Cleveland / DVIDS",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Troopers_Get_Scuba_Certification_in_Guantanamo_Bay_DVIDS94214.jpg",
  },
};

/** Ordre d'affichage du guide. Le slug est le même dans toutes les langues. */
export const ARTICLES = [
  { slug: "study-method", image: "method" },
  { slug: "federations-compared", image: "federations" },
  { slug: "recreational-vs-technical", image: "rec-tec" },
  { slug: "divemaster-and-equivalents", image: "guide" },
  { slug: "becoming-an-instructor", image: "instructor" },
  { slug: "diving-physics", image: "physics" },
  { slug: "physiology-and-decompression", image: "physiology" },
  { slug: "nitrox-explained", image: "nitrox" },
  { slug: "exam-calculations", image: "calculations" },
  // Articles ajoutés le 2026-12-11 : ils réutilisent des photos déjà créditées.
  { slug: "boyles-law-exercises", image: "physics" },
  { slug: "air-consumption", image: "guide" },
  { slug: "decompression-sickness", image: "physiology" },
  { slug: "dive-tables-and-computers", image: "calculations" },
  { slug: "exam-day", image: "exam-day" },
] as const satisfies readonly { slug: string; image: GuideImageKey }[];

export type GuideSlug = (typeof ARTICLES)[number]["slug"];
export type GuideTexts = Record<GuideSlug, ArticleText>;

/** Temps de lecture : environ 200 mots par minute, arrondi à la minute supérieure. */
export function readingMinutes(text: ArticleText): number {
  const words = text.blocks
    .flatMap((b) => {
      switch (b.type) {
        case "ul":
        case "ol":
          return b.items;
        case "calc":
          return [b.title, ...b.lines];
        case "table":
          return [...b.head, ...b.rows.flat()];
        case "tip":
        case "cta":
          return [b.title, b.text];
        default:
          return [b.text];
      }
    })
    .join(" ")
    .split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export const GUIDE_SLUGS: readonly string[] = ARTICLES.map((a) => a.slug);

/** Dates du guide (AAAA-MM-JJ) : première publication et dernière révision du contenu. À mettre à jour quand un article change. */
export const GUIDE_PUBLISHED = "2026-12-09";
export const GUIDE_UPDATED = "2026-12-11";
