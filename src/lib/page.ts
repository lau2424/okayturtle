import "server-only";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./i18n/config";
import { getDictionary, type Dictionary } from "./i18n/dictionary";

export type LangParams = { params: Promise<{ lang: string }> };

export async function pageContext(params: Promise<{ lang: string }>): Promise<{ lang: Locale; t: Dictionary }> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return { lang, t: await getDictionary(lang) };
}

export function formatDate(iso: string | Date, lang: string, withTime = false): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(lang, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(d);
}

export function formatPrice(amountCents: number, currency: string, lang: string): string {
  return new Intl.NumberFormat(lang, { style: "currency", currency, maximumFractionDigits: 0 }).format(amountCents / 100);
}

/** Montant au centime près (prix des lots des centres : 16,15 €). */
export function formatAmount(amountCents: number, currency: string, lang: string): string {
  return new Intl.NumberFormat(lang, { style: "currency", currency: currency.toUpperCase(), minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amountCents / 100);
}
