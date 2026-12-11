import type { Metadata } from "next";
import Link from "next/link";
import { pageContext, type LangParams } from "@/lib/page";
import { absoluteUrl } from "@/lib/seo";
import { uiLocale } from "@/lib/i18n/config";
import { guideLanguage } from "@/lib/guide";
import { SAMPLES } from "@/lib/samples";
import { JsonLd } from "@/components/JsonLd";
import { Turtle } from "@/components/Turtle";
import { IconArrow } from "@/components/icons";

const LETTERS = ["A", "B", "C", "D"] as const;

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: { absolute: t.samples.metaTitle }, description: t.samples.metaDesc };
}

// Dix questions d'exemple : publiques et gratuites, aucune vérification de compte.
// La correction est dans un bloc dépliable natif : fermée au départ, sans script.
export default async function SampleQuestionsPage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  // Les questions existent en français et en anglais ; les autres langues lisent l'anglais, comme le guide.
  const shown = guideLanguage(lang);
  const structured = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t.brand.name, item: absoluteUrl(`/${uiLocale(lang)}`) },
      { "@type": "ListItem", position: 2, name: t.samples.title, item: absoluteUrl(`/${uiLocale(lang)}/sample-questions`) },
    ],
  };

  return (
    <>
      <JsonLd data={structured} />
      <section className="shell narrow stack-lg pt-4" lang={shown}>
        <header className="stack">
          <p><span className="tag tag-orange">{t.pricing.dm} · {t.pricing.instructor}</span></p>
          <h1 className="text-[clamp(1.9rem,5vw,2.8rem)]">{t.samples.title}</h1>
          <p className="text-xl">{t.samples.intro}</p>
          <p className="notice">{t.samples.note}</p>
        </header>

        <ol className="stack-lg">
          {SAMPLES.map((sample, i) => {
            const q = sample[shown];
            return (
              <li key={i} className="card stack">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="tag tag-sky">{t.domains[sample.domain]}</span>
                  <span className="muted">{t.samples.question.replace("{n}", String(i + 1))}</span>
                </p>
                <h2 className="text-xl">{q.stem}</h2>
                <ul className="stack">
                  {q.choices.map((choice, j) => (
                    <li key={j} className="flex items-start gap-3">
                      <span className="choice-letter shrink-0">{LETTERS[j]}</span>
                      <span className="pt-1">{choice}</span>
                    </li>
                  ))}
                </ul>
                <details className="group">
                  <summary className="btn btn-light btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">{t.samples.show}</summary>
                  <div className="card card-sky card-flat stack mt-4">
                    <p className="font-bold">{t.samples.answer.replace("{letter}", LETTERS[sample.answer])} · {q.choices[sample.answer]}</p>
                    <p>{q.explanation}</p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>

        <aside className="card card-sky grid gap-4 sm:grid-cols-[auto_1fr] items-center">
          <Turtle mood="happy" className="w-28 mx-auto" />
          <div className="stack">
            <p className="font-display text-2xl font-semibold">{t.samples.ctaTitle}</p>
            <p>{t.samples.ctaText}</p>
            <p className="flex flex-wrap gap-3">
              <Link className="btn btn-primary" href={`/${lang}/start`}>{t.home.cta} <IconArrow /></Link>
              <Link className="btn btn-light" href={`/${lang}/guide`}>{t.samples.guideLink}</Link>
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
