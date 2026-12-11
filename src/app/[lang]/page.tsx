import type { Metadata } from "next";
import Link from "next/link";
import { pageContext, type LangParams } from "@/lib/page";
import { Turtle } from "@/components/Turtle";
import { IconArrow, IconChart, IconGauge, IconMask, WaveDivider } from "@/components/icons";
import { GuideCard } from "@/components/Guide";
import { getArticles } from "@/lib/guide";
import { OFFERS } from "@/lib/offers";
import { absoluteUrl, publisherLd } from "@/lib/seo";
import { uiLocale } from "@/lib/i18n/config";
import { JsonLd } from "@/components/JsonLd";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: { absolute: t.seo.homeTitle } };
}


export default async function Home({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const points = [
    { icon: <IconMask className="w-8 h-8" />, title: t.home.p1t, text: t.home.p1d, tone: "card-sky" },
    { icon: <IconGauge className="w-8 h-8" />, title: t.home.p2t, text: t.home.p2d, tone: "" },
    { icon: <IconChart className="w-8 h-8" />, title: t.home.p3t, text: t.home.p3d, tone: "card-peach" },
  ];
  const steps = [t.home.s1, t.home.s2, t.home.s3, t.home.s4];
  const featured = getArticles(lang).slice(0, 3);
  const topics = [
    { title: t.domains.physics, text: t.home.tPhysics },
    { title: t.domains.physiology, text: t.home.tPhysiology },
    { title: t.domains.decompression, text: t.home.tDecompression },
    { title: t.domains.equipment, text: t.home.tEquipment },
    { title: t.domains.environment, text: t.home.tEnvironment },
    { title: t.domains.skills, text: t.home.tSkills },
    { title: t.domains.standards, text: t.home.tStandards },
  ];
  const faq = [
    { q: t.home.q1, a: t.home.a1 },
    { q: t.home.q2, a: t.home.a2 },
    { q: t.home.q3, a: t.home.a3 },
    { q: t.home.q4, a: t.home.a4 },
    { q: t.home.q5, a: t.home.a5 },
  ];

  const home = absoluteUrl(`/${uiLocale(lang)}`);
  const structured = {
    "@graph": [
      publisherLd(),
      { "@type": "WebSite", "@id": absoluteUrl("/#website"), url: home, name: t.brand.name, inLanguage: uiLocale(lang), publisher: { "@id": absoluteUrl("/#organization") } },
      {
        "@type": "WebApplication",
        name: t.brand.name,
        url: home,
        description: t.home.subtitle,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: uiLocale(lang),
        publisher: { "@id": absoluteUrl("/#organization") },
        // Prix affichés sur la page Tarifs : accès de 30 jours, paiement unique.
        offers: [
          { "@type": "Offer", name: t.pricing.dm, price: (OFFERS.divemaster.amountCents / 100).toFixed(2), priceCurrency: OFFERS.divemaster.currency, url: absoluteUrl(`/${uiLocale(lang)}/pricing`) },
          { "@type": "Offer", name: t.pricing.instructor, price: (OFFERS.instructor.amountCents / 100).toFixed(2), priceCurrency: OFFERS.instructor.currency, url: absoluteUrl(`/${uiLocale(lang)}/pricing`) },
        ],
      },
      // Mêmes questions et réponses que la partie « Questions fréquentes » affichée plus bas.
      { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };

  return (
    <>
      <JsonLd data={structured} />
      <section className="shell grid gap-8 md:grid-cols-[1.25fr_1fr] items-center pt-6 pb-10">
        <div className="stack">
          <p><span className="tag tag-orange">{t.pricing.dm} · {t.pricing.instructor}</span></p>
          <h1>{t.home.title}</h1>
          <p className="text-xl max-w-xl">{t.home.subtitle}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link className="btn btn-primary" href={`/${lang}/start`}>{t.home.cta} <IconArrow /></Link>
            <Link className="btn btn-light" href={`/${lang}/pricing`}>{t.home.secondary}</Link>
          </div>
        </div>
        <div className="card card-sky grid place-items-center py-8">
          <Turtle mood="wave" className="w-64 max-w-full bob" title="Okay Turtle" />
          <p className="font-display text-lg text-center">{t.brand.tagline}</p>
        </div>
      </section>

      <WaveDivider />
      <section className="bg-sky py-10">
        <div className="shell grid gap-5 md:grid-cols-3">
          {points.map((p) => (
            <article key={p.title} className={`card ${p.tone} stack`}>
              {p.icon}
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="shell py-12 stack-lg">
        <h2>{t.home.how}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s} className="card card-flat stack">
              <span className="choice-letter">{i + 1}</span>
              <p className="font-bold">{s}</p>
            </li>
          ))}
        </ol>
        <p><Link className="btn btn-primary" href={`/${lang}/start`}>{t.home.cta} <IconArrow /></Link></p>
      </section>

      <section className="shell pb-12 stack-lg">
        <div className="stack max-w-3xl">
          <h2>{t.home.topicsTitle}</h2>
          <p className="text-lg">{t.home.topicsText}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <li key={topic.title} className="card card-flat stack">
              <h3>{topic.title}</h3>
              <p>{topic.text}</p>
            </li>
          ))}
        </ul>
        <p><Link className="btn btn-light" href={`/${lang}/sample-questions`}>{t.samples.homeLink} <IconArrow /></Link></p>
      </section>

      <WaveDivider />
      <section className="bg-sky py-12">
        <div className="shell stack-lg">
          <div className="stack max-w-3xl">
            <p><span className="tag tag-orange">{t.home.guideTag}</span></p>
            <h2>{t.home.guideTitle}</h2>
            <p className="text-lg">{t.home.guideText}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((article) => <GuideCard key={article.slug} article={article} lang={lang} t={t} />)}
          </div>
          <p><Link className="btn btn-light" href={`/${lang}/guide`}>{t.home.guideAll} <IconArrow /></Link></p>
        </div>
      </section>

      <section className="shell py-12 stack-lg">
        <h2>{t.home.faqTitle}</h2>
        <div className="stack max-w-3xl">
          {faq.map((f) => (
            // Bloc dépliable natif : fermé au départ, sans script, et la réponse reste dans le code de la page.
            <details key={f.q} className="card card-flat group">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <h3>{f.q}</h3>
                <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p className="pt-4">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
