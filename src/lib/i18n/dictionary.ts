import "server-only";
import en from "./dictionaries/en.json";
import type { Locale } from "./config";

export type Dictionary = typeof en;

// Seuls l'anglais et le français ont un dictionnaire d'interface pour l'instant.
// Les autres langues retombent sur l'anglais, section par section.
const loaders: Partial<Record<Locale, () => Promise<Partial<Dictionary>>>> = {
  fr: () => import("./dictionaries/fr.json").then((m) => m.default),
};

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const load = loaders[locale];
  if (!load) return en;
  const partial = await load();
  const merged: Record<string, unknown> = {};
  for (const key of Object.keys(en) as (keyof Dictionary)[]) {
    merged[key] = { ...en[key], ...(partial[key] ?? {}) };
  }
  return merged as Dictionary;
}

export function hasUiTranslation(locale: Locale): boolean {
  return locale === "en" || locale in loaders;
}
