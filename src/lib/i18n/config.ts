export const locales = ["en", "fr", "es", "de", "it", "pt", "nl", "ja", "zh", "ko", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
// Langues dont l'interface est réellement traduite. Les autres retombent sur l'anglais.
export const translatedLocales: readonly Locale[] = ["en", "fr"];
export const rtlLocales: readonly Locale[] = ["ar"];

export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  nl: "Nederlands",
  ja: "日本語",
  zh: "中文",
  ko: "한국어",
  ar: "العربية",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return rtlLocales.includes(locale) ? "rtl" : "ltr";
}

/** Langue réellement affichée : celle de l'URL si son interface est traduite, l'anglais sinon. */
export function uiLocale(locale: Locale): Locale {
  return translatedLocales.includes(locale) ? locale : defaultLocale;
}

/**
 * Choisit la langue à partir de l'en-tête Accept-Language, parmi les langues dont l'interface est traduite :
 * un navigateur en espagnol arrive sur /en, pas sur une page /es affichée en anglais.
 */
export function pickLocale(header: string | null): Locale {
  if (!header) return defaultLocale;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    const base = tag.split("-")[0];
    if (isLocale(base) && translatedLocales.includes(base)) return base;
  }
  return defaultLocale;
}
