import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Fredoka, Nunito_Sans } from "next/font/google";
import { connection } from "next/server";
import "../globals.css";
import { headers } from "next/headers";
import { defaultLocale, dirOf, translatedLocales, uiLocale } from "@/lib/i18n/config";
import { appUrl } from "@/lib/config";
import { OG_IMAGE, ogLocale } from "@/lib/seo";
import { pageContext } from "@/lib/page";
import { getCurrentUser } from "@/lib/dal/auth";
import { getMyCenter } from "@/lib/dal/centers";
import { logoutAction } from "../actions";
import { LangSwitcher } from "@/components/LangSwitcher";
import { ServiceWorker } from "@/components/ServiceWorker";
import { Turtle } from "@/components/Turtle";

const display = Fredoka({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--font-display-latin", display: "swap" });
const body = Nunito_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-body-latin", display: "swap" });

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang, t } = await pageContext(params);
  // Chemin sans la langue, posé par le proxy. Absent (préchargement) : on ne déclare rien plutôt qu'une adresse fausse.
  const path = (await headers()).get("x-pathname");
  const rest = path?.startsWith(`/${lang}`) ? path.slice(lang.length + 1).replace(/\/$/, "") : null;
  const shown = uiLocale(lang);
  const base = appUrl();
  return {
    metadataBase: new URL(base),
    applicationName: t.brand.name,
    title: { default: t.brand.name, template: `%s · ${t.brand.name}` },
    description: t.home.subtitle,
    // Valeurs de partage par défaut : une page qui ne définit pas les siennes en hérite,
    // et le titre comme la description de partage reprennent alors ceux de la page.
    openGraph: {
      type: "website",
      siteName: t.brand.name,
      locale: ogLocale(shown),
      images: [OG_IMAGE],
      ...(rest !== null ? { url: `${base}/${shown}${rest}` } : {}),
    },
    twitter: { card: "summary_large_image" },
    // Une langue pas encore traduite affiche la page anglaise : elle n'est pas indexée et renvoie vers l'anglais.
    ...(shown !== lang ? { robots: { index: false, follow: true } } : {}),
    ...(rest !== null
      ? {
          alternates: {
            canonical: `${base}/${shown}${rest}`,
            languages: { ...Object.fromEntries(translatedLocales.map((l) => [l, `${base}/${l}${rest}`])), "x-default": `${base}/${defaultLocale}${rest}` },
          },
        }
      : {}),
  };
}

export const viewport: Viewport = { themeColor: "#213E6D", width: "device-width", initialScale: 1 };

export default async function LangLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  // Rendu dynamique partout : nécessaire au nonce de la CSP.
  await connection();
  const { lang, t } = await pageContext(params);
  const user = await getCurrentUser();
  const center = user ? await getMyCenter(user.id) : null;

  return (
    // Langue pas encore traduite : le texte affiché est anglais, la page le dit et s'écrit de gauche à droite.
    <html lang={uiLocale(lang)} dir={dirOf(uiLocale(lang))} className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <header className="shell flex items-center justify-between gap-2 sm:gap-3 py-4">
          <Link href={user ? `/${lang}/dashboard` : `/${lang}`} className="flex items-center gap-2 no-underline whitespace-nowrap">
            <Turtle className="w-12 h-10" />
            <span className="font-display text-lg sm:text-xl font-semibold max-[400px]:sr-only">{t.brand.name}</span>
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2 justify-end">
            {user ? (
              <>
                {center && center.status !== "closed" && (
                  // Masqué sur mobile, faute de place : la page Compte y mène, et le gérant arrive sur son espace à la connexion.
                  <Link className="btn btn-light btn-sm max-sm:hidden" href={`/${lang}/center`}>{t.nav.center}</Link>
                )}
                <Link className="btn btn-light btn-sm max-md:hidden" href={`/${lang}/guide`}>{t.nav.guide}</Link>
                <Link className="btn btn-light btn-sm max-sm:hidden" href={`/${lang}/history`}>{t.nav.history}</Link>
                <Link className="btn btn-light btn-sm" href={`/${lang}/account`}>{t.nav.account}</Link>
                <form action={logoutAction} className="max-sm:hidden">
                  <input type="hidden" name="lang" value={lang} />
                  <button className="btn btn-light btn-sm" type="submit">{t.nav.logout}</button>
                </form>
              </>
            ) : (
              <>
                <Link className="btn btn-light btn-sm" href={`/${lang}/guide`}>{t.nav.guide}</Link>
                <Link className="btn btn-light btn-sm max-sm:hidden" href={`/${lang}/pricing`}>{t.nav.pricing}</Link>
                <Link className="btn btn-light btn-sm" href={`/${lang}/login`}>{t.nav.login}</Link>
              </>
            )}
            <LangSwitcher current={lang} label={t.nav.language} soon={t.nav.soon} />
          </nav>
        </header>
        <main className="flex-1 pb-16">{children}</main>
        <footer className="bg-navy text-cream">
          <div className="shell py-8 text-sm stack">
            <p className="font-display text-lg">{t.brand.name} · {t.brand.tagline}</p>
            <p className="opacity-85 max-w-3xl">{t.footer.independent}</p>
            <p className="flex flex-wrap gap-x-5 gap-y-1">
              <Link className="underline underline-offset-4" href={`/${lang}/guide`}>{t.footer.guide}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/sample-questions`}>{t.samples.link}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/news`}>{t.news.link}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/legal/terms`}>{t.footer.terms}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/legal/privacy`}>{t.footer.privacy}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/legal/imprint`}>{t.footer.imprint}</Link>
              <Link className="underline underline-offset-4" href={`/${lang}/center`}>{t.footer.centers}</Link>
            </p>
          </div>
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
