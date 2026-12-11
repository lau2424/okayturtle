import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { getFederationWithLevels } from "@/lib/dal/catalog";
import { getArticle } from "@/lib/guide";
import { absoluteUrl } from "@/lib/seo";
import { uiLocale } from "@/lib/i18n/config";
import { JsonLd } from "@/components/JsonLd";
import { chooseLevelAction } from "../../../../actions";
import { IconArrow, IconBack, IconClock, IconFlag, IconShell } from "@/components/icons";

type Props = { params: Promise<{ lang: string; fed: string; tier: string }> };

const TIERS = ["divemaster", "instructor"] as const;
// Article du guide qui présente le niveau, selon le palier.
const TIER_ARTICLE = { divemaster: "divemaster-and-equivalents", instructor: "becoming-an-instructor" } as const;

/** Fédération et niveau du palier demandé (un niveau par palier et par fédération), ou null. */
async function find(fed: string, tier: string) {
  if (!TIERS.includes(tier as (typeof TIERS)[number])) return null;
  const federation = await getFederationWithLevels(fed);
  const level = federation?.levels.find((l) => l.tier === tier);
  return federation && level ? { federation, level } : null;
}

const fill = (text: string, fed: string, level: string) => text.replaceAll("{fed}", fed).replaceAll("{level}", level);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t } = await pageContext(params);
  const { fed, tier } = await params;
  const found = await find(fed, tier);
  if (!found) return {};
  const title = fill(t.level.metaTitle, found.federation.name, found.level.name);
  return {
    // Titre long : sans le nom du site à la suite, pour ne pas être coupé dans les résultats de recherche.
    title: title.length > 46 ? { absolute: title } : title,
    description: fill(t.level.metaDesc, found.federation.name, found.level.name),
  };
}

// Présentation d'un niveau d'une fédération : publique, aucune vérification de compte.
export default async function LevelPage({ params }: Props) {
  const { lang, t } = await pageContext(params);
  const { fed, tier } = await params;
  const found = await find(fed, tier);
  if (!found) notFound();
  const { federation, level } = found;
  // Ancienne adresse de la fédération (identifiant public) : redirigée vers l'adresse lisible.
  if (fed !== federation.code) permanentRedirect(`/${lang}/start/${federation.code}/${level.tier}`);

  const text = (s: string) => fill(s, federation.name, level.name);
  const other = federation.levels.find((l) => l.tier !== level.tier);
  const article = getArticle(lang, TIER_ARTICLE[level.tier]);
  const topics = [
    { title: t.domains.physics, text: t.home.tPhysics },
    { title: t.domains.physiology, text: t.home.tPhysiology },
    { title: t.domains.decompression, text: t.home.tDecompression },
    { title: t.domains.equipment, text: t.home.tEquipment },
    { title: t.domains.environment, text: t.home.tEnvironment },
    { title: t.domains.skills, text: t.home.tSkills },
  ];
  const shown = uiLocale(lang);
  const structured = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t.brand.name, item: absoluteUrl(`/${shown}`) },
      { "@type": "ListItem", position: 2, name: federation.name, item: absoluteUrl(`/${shown}/start/${federation.code}`) },
      { "@type": "ListItem", position: 3, name: level.name, item: absoluteUrl(`/${shown}/start/${federation.code}/${level.tier}`) },
    ],
  };

  return (
    <>
      <JsonLd data={structured} />
      <section className="shell stack-lg pt-4">
        <Link className="link inline-flex items-center gap-1" href={`/${lang}/start/${federation.code}`}><IconBack className="w-5 h-5" /> {federation.name}</Link>
        <div className="stack max-w-3xl">
          <p className="flex flex-wrap gap-2">
            <span className="tag tag-sky">{federation.name}</span>
            <span className="tag">{level.tier === "instructor" ? t.start.tierInstructor : t.start.tierDm}</span>
          </p>
          <h1>{text(t.level.title)}</h1>
          <p className="text-lg">{text(t.level.intro)}</p>
          <p className="notice">{text(t.level.independent)}</p>
        </div>

        <form action={chooseLevelAction} className={`card stack max-w-3xl ${level.tier === "instructor" ? "card-peach" : "card-sky"}`}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="level" value={level.publicId} />
          <h2>{t.start.formatTitle}</h2>
          {level.format ? (
            <>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                <li className="flex items-center gap-1.5"><IconShell className="w-5 h-5" /> {level.format.totalQuestions} {t.start.questions}</li>
                <li className="flex items-center gap-1.5"><IconClock className="w-5 h-5" /> {level.format.durationMinutes} {t.start.minutes}</li>
                <li className="flex items-center gap-1.5"><IconFlag className="w-5 h-5" /> {level.format.passPercent}% {t.start.passMark}</li>
              </ul>
              {level.format.isDemo && <p className="notice notice-warn">{t.start.demoFormat}</p>}
            </>
          ) : (
            <p className="notice">{t.start.noFormat}</p>
          )}
          <p><button className="btn btn-primary" type="submit">{t.home.cta} <IconArrow /></button></p>
        </form>

        <div className="stack">
          <h2>{t.level.domainsTitle}</h2>
          <p className="max-w-3xl">{text(federation.standardsReady ? t.level.standardsYes : t.level.standardsNo)}</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => (
              <li key={topic.title} className="card card-flat stack">
                <h3>{topic.title}</h3>
                <p>{topic.text}</p>
              </li>
            ))}
            {federation.standardsReady && (
              <li className="card card-flat stack">
                <h3>{t.domains.standards}</h3>
                <p>{t.home.tStandards}</p>
              </li>
            )}
          </ul>
        </div>

        <div className="stack max-w-3xl">
          <h2>{t.level.howTitle}</h2>
          <ol className="list-decimal ps-6 space-y-2 marker:font-bold">
            <li>{t.home.s2}</li>
            <li>{t.home.s3}</li>
            <li>{t.home.s4}</li>
          </ol>
          <p>{t.home.p2d} {t.home.p3d}</p>
        </div>

        <div className="stack max-w-3xl">
          <h2>{t.level.moreTitle}</h2>
          <ul className="stack">
            <li><Link className="link" href={`/${lang}/sample-questions`}>{t.samples.homeLink}</Link></li>
            {article && <li><Link className="link" href={`/${lang}/guide/${article.slug}`}>{article.title}</Link></li>}
            <li><Link className="link" href={`/${lang}/pricing`}>{t.home.secondary}</Link></li>
            {other && <li><Link className="link" href={`/${lang}/start/${federation.code}/${other.tier}`}>{fill(t.level.other, federation.name, other.name)}</Link></li>}
          </ul>
        </div>
      </section>
    </>
  );
}
