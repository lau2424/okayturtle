import type { Metadata } from "next";
import Link from "next/link";
import { pageContext, type LangParams } from "@/lib/page";
import { guideLanguage } from "@/lib/guide";
import { STEPS, UPCOMING } from "@/lib/news";
import { IconArrow } from "@/components/icons";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.news.metaTitle, description: t.news.metaDesc };
}

/** Seul balisage accepté dans les textes des nouveautés : **gras**. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}</>;
}

// Nouveautés et feuille de route : page publique, contenu écrit dans src/lib/news.ts.
export default async function NewsPage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  // Écrit en français et en anglais ; les autres langues lisent l'anglais, comme le guide.
  const shown = guideLanguage(lang);

  return (
    <section className="shell narrow stack-lg pt-4" lang={shown}>
      <header className="stack">
        <h1 className="text-[clamp(1.9rem,5vw,2.8rem)]">{t.news.title}</h1>
        <p className="text-xl">{t.news.intro}</p>
      </header>

      <div className="stack">
        <h2>{t.news.upcomingTitle}</h2>
        <ul className="stack">
          {UPCOMING.map((item) => (
            <li key={item[shown].title} className="card card-peach card-flat stack">
              <p><span className="tag tag-orange">{t.news.upcomingTag}</span></p>
              <h3>{item[shown].title}</h3>
              <p>{item[shown].text}</p>
            </li>
          ))}
        </ul>
        <p className="notice">{t.news.upcomingNote}</p>
      </div>

      <div className="stack">
        <h2>{t.news.doneTitle}</h2>
        <ol className="stack-lg">
          {STEPS.map((step, index) => (
            <li key={step[shown].title} className="card stack">
              <p><span className="tag tag-sky">{t.news.step.replace("{n}", String(STEPS.length - index))}</span></p>
              <h3 className="text-xl">{step[shown].title}</h3>
              <ul className="list-disc ps-6 space-y-2 marker:text-orange">
                {step[shown].items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
              </ul>
            </li>
          ))}
        </ol>
      </div>

      <p><Link className="btn btn-primary" href={`/${lang}/start`}>{t.home.cta} <IconArrow /></Link></p>
    </section>
  );
}
