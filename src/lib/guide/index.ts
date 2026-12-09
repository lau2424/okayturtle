import "server-only";
import type { Locale } from "@/lib/i18n/config";
import type { Article, GuideImage, GuideImageKey } from "./types";
import { fr } from "./fr";
import { en } from "./en";
import { ARTICLES, GUIDE_SLUGS, IMAGE_CREDITS, readingMinutes, type GuideTexts } from "./catalog";

import method from "./images/method.jpg";
import federations from "./images/federations.jpg";
import recTec from "./images/rec-tec.jpg";
import guide from "./images/guide.jpg";
import instructor from "./images/instructor.jpg";
import physics from "./images/physics.jpg";
import physiology from "./images/physiology.jpg";
import nitrox from "./images/nitrox.jpg";
import calculations from "./images/calculations.jpg";
import examDay from "./images/exam-day.jpg";

export type { Article, Block } from "./types";
export type { GuideSlug, GuideTexts } from "./catalog";
export { GUIDE_SLUGS };

// Fichiers des photos ; auteurs et licences dans catalog.ts.

const SOURCES: Record<GuideImageKey, GuideImage["src"]> = {
  method,
  federations,
  "rec-tec": recTec,
  guide,
  instructor,
  physics,
  physiology,
  nitrox,
  calculations,
  "exam-day": examDay,
};

const IMAGES = Object.fromEntries(
  Object.entries(IMAGE_CREDITS).map(([key, credit]) => [key, { ...credit, src: SOURCES[key as GuideImageKey] }]),
) as Record<GuideImageKey, GuideImage>;

// Le guide est écrit en français et en anglais. Les autres langues lisent la version anglaise,
// comme le reste de l'interface.
function textsFor(lang: Locale): GuideTexts {
  return lang === "fr" ? fr : en;
}

export function guideLanguage(lang: Locale): "fr" | "en" {
  return lang === "fr" ? "fr" : "en";
}

export function getArticles(lang: Locale): Article[] {
  const texts = textsFor(lang);
  return ARTICLES.map((a) => ({ ...texts[a.slug], slug: a.slug, minutes: readingMinutes(texts[a.slug]), image: IMAGES[a.image] }));
}

export function getArticle(lang: Locale, slug: string): Article | null {
  return getArticles(lang).find((a) => a.slug === slug) ?? null;
}

