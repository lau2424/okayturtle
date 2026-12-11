import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { getFederationWithLevels } from "@/lib/dal/catalog";
import { chooseLevelAction } from "../../../actions";
import { IconBack, IconClock, IconFlag, IconShell } from "@/components/icons";

export async function generateMetadata({ params }: { params: Promise<{ lang: string; fed: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  const { fed } = await params;
  const federation = await getFederationWithLevels(fed);
  if (!federation) return {};
  return { title: t.seo.fedTitle.replace("{fed}", federation.name), description: t.seo.fedDesc.replace("{fed}", federation.name) };
}

export default async function LevelsPage({ params }: { params: Promise<{ lang: string; fed: string }> }) {
  const { lang, t } = await pageContext(params);
  const { fed } = await params;
  const federation = await getFederationWithLevels(fed);
  if (!federation) notFound();
  // Ancienne adresse (identifiant public) : redirigée vers l'adresse lisible.
  if (fed !== federation.code) permanentRedirect(`/${lang}/start/${federation.code}`);

  return (
    <section className="shell stack-lg pt-4">
      <Link className="link inline-flex items-center gap-1" href={`/${lang}/start`}><IconBack className="w-5 h-5" /> {t.start.back}</Link>
      <div className="stack">
        <p><span className="tag tag-sky">{federation.name}</span></p>
        <h1>{t.start.levelTitle}</h1>
        <p className="max-w-3xl">{t.seo.fedIntro.replaceAll("{fed}", federation.name)}</p>
        {federation.standardsReady && <p className="muted">{t.start.standardsReady}</p>}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {federation.levels.map((level) => (
          <form key={level.publicId} action={chooseLevelAction} className={`card stack ${level.tier === "instructor" ? "card-peach" : "card-sky"}`}>
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="level" value={level.publicId} />
            <p><span className="tag">{level.tier === "instructor" ? t.start.tierInstructor : t.start.tierDm}</span></p>
            <h2>{level.name}</h2>
            {level.format ? (
              <div className="stack">
                <p className="font-bold">{t.start.formatTitle}</p>
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                  <li className="flex items-center gap-1.5"><IconShell className="w-5 h-5" /> {level.format.totalQuestions} {t.start.questions}</li>
                  <li className="flex items-center gap-1.5"><IconClock className="w-5 h-5" /> {level.format.durationMinutes} {t.start.minutes}</li>
                  <li className="flex items-center gap-1.5"><IconFlag className="w-5 h-5" /> {level.format.passPercent}% {t.start.passMark}</li>
                </ul>
                {level.format.isDemo && <p className="notice notice-warn">{t.start.demoFormat}</p>}
              </div>
            ) : (
              <p className="notice">{t.start.noFormat}</p>
            )}
            <button className="btn btn-primary" type="submit">{t.start.choose}</button>
            <p><Link className="link" href={`/${lang}/start/${federation.code}/${level.tier}`}>{t.level.details}</Link></p>
          </form>
        ))}
      </div>
    </section>
  );
}
