import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatDate, type LangParams } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getLevelSummary } from "@/lib/dal/catalog";
import { covers, freeRemaining, getAccess } from "@/lib/dal/access";
import { getDashboardStats, listHistory } from "@/lib/dal/attempts";
import { percent } from "@/lib/scoring";
import { startPracticeAction } from "../../actions";
import { Turtle } from "@/components/Turtle";
import { IconArrow, IconClock, IconRepeat, IconTank } from "@/components/icons";
import { LocalTime } from "@/components/LocalTime";

export default async function Dashboard({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const level = await getLevelSummary(user.levelId);
  if (!level) redirect(`/${lang}/start`);

  const [access, stats, history] = await Promise.all([
    getAccess(user.id),
    getDashboardStats(user, level.levelId),
    listHistory(user, 5),
  ]);
  const full = covers(access, level.tier);
  const remaining = full ? null : await freeRemaining(user.id);
  const domains = t.domains as Record<string, string>;
  // Le palier est nommé : un accès Divemaster ne couvre pas un niveau moniteur.
  const accessLabel = access.tier && access.endsAt
    ? `${t.dash.accessUntil.replace("{tier}", access.tier === "instructor" ? t.pricing.instructor : t.pricing.dm)} ${formatDate(access.endsAt, lang)}`
    : null;

  return (
    <section className="shell stack-lg pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="stack">
          <h1>{t.dash.hello}</h1>
          <p className="flex flex-wrap items-center gap-2">
            <span className="tag tag-sky">{level.federationName}</span>
            <span className="tag">{level.levelName}</span>
            <Link className="link text-sm" href={`/${lang}/start`}>{t.dash.changeLevel}</Link>
          </p>
        </div>
        <div className="text-end">
          {full && accessLabel ? (
            <p className="tag tag-orange">{accessLabel}</p>
          ) : (
            <div className="stack">
              {accessLabel && <p className="tag tag-orange">{accessLabel}</p>}
              <p className="tag tag-peach">{t.dash.freeLeft} : {remaining}</p>
              <p><Link className="btn btn-primary btn-sm" href={`/${lang}/pricing`}>{t.dash.upgrade}</Link></p>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="card card-sky stack">
          <IconTank className="w-9 h-9" />
          <h2 className="text-2xl">{t.dash.practice}</h2>
          <p>{t.dash.practiceHint}</p>
          <p className="mt-auto"><Link className="btn btn-primary" href={`/${lang}/practice`}>{t.session.start} <IconArrow /></Link></p>
        </div>
        <div className="card stack">
          <IconClock className="w-9 h-9" />
          <h2 className="text-2xl">{t.dash.exam}</h2>
          <p>{t.dash.examHint}</p>
          <p><Link className="btn btn-light" href={`/${lang}/exam`}>{t.exam.title} <IconArrow /></Link></p>
        </div>
        <div className="card card-peach stack">
          <IconRepeat className="w-9 h-9" />
          <h2 className="text-2xl">{t.dash.mistakes}</h2>
          {stats.mistakes > 0 ? (
            <>
              <p>{t.dash.mistakesHint} ({stats.mistakes})</p>
              <form action={startPracticeAction}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="size" value="20" />
                <input type="hidden" name="mistakes" value="1" />
                <button className="btn btn-light" type="submit">{t.session.start} <IconArrow /></button>
              </form>
            </>
          ) : (
            <p>{t.dash.noMistakes}</p>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card stack">
          <h2 className="text-2xl">{t.dash.ready}</h2>
          {stats.readiness ? (
            <>
              <p className="font-display text-5xl font-semibold">{stats.readiness.average}%</p>
              <meter className="sr-only" min={0} max={100} value={stats.readiness.average} />
              <progress className={`bar bar-lg ${stats.readiness.average >= stats.readiness.passPercent ? "bar-navy" : "bar-orange"}`} max={100} value={stats.readiness.average} />
              <p className="muted text-sm">{t.result.passMark} : {stats.readiness.passPercent}%. {t.dash.readyHint}</p>
            </>
          ) : (
            <p className="muted">{t.dash.readyNone}</p>
          )}
        </div>
        <div className="card stack">
          <h2 className="text-2xl">{t.dash.byDomain}</h2>
          {stats.byDomain.length === 0 ? (
            <div className="flex items-center gap-4">
              <Turtle mood="think" className="w-24 flex-none" />
              <p className="muted">{t.dash.empty}</p>
            </div>
          ) : (
            <ul className="stack">
              {stats.byDomain.map((d) => (
                <li key={d.code}>
                  <div className="flex justify-between gap-3 text-sm font-bold">
                    <span>{domains[d.code] ?? d.code}</span>
                    <span>{percent(d.correct, d.total)}% · {d.total} {t.dash.answered}</span>
                  </div>
                  <progress className="bar" max={100} value={percent(d.correct, d.total)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="card card-flat stack">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl">{t.dash.recent}</h2>
            <Link className="link" href={`/${lang}/history`}>{t.nav.history}</Link>
          </div>
          <ul className="stack">
            {history.map((h) => (
              <li key={h.attemptId} className="flex flex-wrap items-center justify-between gap-2">
                <span><LocalTime iso={h.startedAt} lang={lang} time /> · {t.history[h.kind]}</span>
                {h.finished ? (
                  <Link className="link" href={`/${lang}/attempt/${h.attemptId}/result`}>{h.correct}/{h.total} · {h.percent}%</Link>
                ) : (
                  <Link className="btn btn-sky btn-sm" href={`/${lang}/attempt/${h.attemptId}`}>{t.history.resume}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
