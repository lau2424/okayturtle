import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatDate, type LangParams } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { STANDARDS_DOMAIN, getLevelSummary, listDomainsForLevel } from "@/lib/dal/catalog";
import { covers, freeRemaining, getAccess } from "@/lib/dal/access";
import { getDashboardStats, getInProgress, listHistory } from "@/lib/dal/attempts";
import { getProfile } from "@/lib/dal/profile";
import { percent } from "@/lib/scoring";
import { startPracticeAction } from "../../actions";
import { IconArrow, IconClock, IconRepeat, IconTank } from "@/components/icons";
import { LocalTime } from "@/components/LocalTime";
import { sessionKindLabel } from "@/lib/session-label";
import { THEME_SESSION_SIZE } from "@/lib/config";

// Un thème ne devient « point faible » qu'avec assez de réponses pour que son score veuille dire quelque chose.
const MIN_ANSWERS_FOR_WEAK_SPOT = 10;

export default async function Dashboard({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const level = await getLevelSummary(user.levelId);
  if (!level) redirect(`/${lang}/start`);

  const [access, stats, history, inProgress, levelDomains, profile] = await Promise.all([
    getAccess(user.id),
    getDashboardStats(user, level.levelId),
    listHistory(user, 5),
    getInProgress(user),
    listDomainsForLevel(level.levelId),
    getProfile(user),
  ]);
  const full = covers(access, level.tier);
  const remaining = full ? null : await freeRemaining(user.id);
  const domainNames = t.domains as Record<string, string>;
  const nameOf = (code: string) => (code === STANDARDS_DOMAIN ? `${t.session.standards} ${level.federationName}` : (domainNames[code] ?? code));
  // Le palier est nommé : un accès Divemaster ne couvre pas un niveau moniteur.
  const accessLabel = access.tier && access.endsAt
    ? `${t.dash.accessUntil.replace("{tier}", access.tier === "instructor" ? t.pricing.instructor : t.pricing.dm)} ${formatDate(access.endsAt, lang)}`
    : null;

  // Thèmes de l'examen préparé, du plus faible au plus fort ; ceux jamais travaillés à la fin.
  const themes = levelDomains
    .map((d) => {
      const s = stats.byDomain.find((x) => x.code === d.code);
      return { code: d.code, total: s?.total ?? 0, pct: s ? percent(s.correct, s.total) : null };
    })
    .sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101));
  const weakest = themes.find((x) => x.pct !== null && x.total >= MIN_ANSWERS_FOR_WEAK_SPOT) ?? null;
  const answeredAny = stats.byDomain.length > 0;
  const gap = stats.readiness ? stats.readiness.passPercent - stats.readiness.average : 0;

  const trainForm = (code: string | null, label: string, className: string) => (
    <form action={startPracticeAction}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="size" value={code ? THEME_SESSION_SIZE : 20} />
      {code === STANDARDS_DOMAIN ? <input type="hidden" name="block" value="standards" /> : code ? <input type="hidden" name="domain" value={code} /> : null}
      <button className={className} type="submit">{label} <IconArrow /></button>
    </form>
  );

  return (
    <section className="shell stack-lg pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="stack">
          <h1>{profile.firstName ? `${t.dash.greeting} ${profile.firstName}` : t.dash.greeting}</h1>
          <p className="flex flex-wrap items-center gap-2">
            <span>{t.dash.preparing}</span>
            <span className="tag">{level.levelName}</span>
            <span className="tag tag-sky">{level.federationName}</span>
            <Link className="link text-sm" href={`/${lang}/start`}>{t.dash.changeLevel}</Link>
          </p>
        </div>
        <div className="text-end stack">
          {accessLabel && <p className="tag tag-orange">{accessLabel}</p>}
          {!full && (
            <>
              <p className="tag tag-peach">{t.dash.freeLeft} : {remaining}</p>
              <p><Link className="btn btn-primary btn-sm" href={`/${lang}/pricing`}>{t.dash.upgrade}</Link></p>
            </>
          )}
        </div>
      </div>

      {/* Une seule action mise en avant : reprendre, sinon le point faible, sinon la première séance. */}
      <div className="card card-sky stack">
        <p className="label">{t.dash.nextStep}</p>
        {inProgress ? (
          <>
            <h2 className="text-3xl">{inProgress.kind === "exam" ? t.dash.resumeExam : t.dash.resumeTitle}</h2>
            <p className="flex flex-wrap items-center gap-2">
              <span className="tag">{sessionKindLabel(t, inProgress.kind, inProgress.domainCode)}</span>
              <span>{t.dash.progress.replace("{n}", String(inProgress.answered)).replace("{total}", String(inProgress.total))}</span>
            </p>
            <progress className="bar" max={inProgress.total} value={inProgress.answered} />
            <p><Link className="btn btn-primary" href={`/${lang}/attempt/${inProgress.attemptId}`}>{t.dash.resume} <IconArrow /></Link></p>
          </>
        ) : remaining === 0 ? (
          // Quota gratuit épuisé : lancer une séance serait refusé, la prochaine étape est l'accès complet.
          <>
            <h2 className="text-3xl">{t.dash.quotaTitle}</h2>
            <p>{t.dash.quotaHint}</p>
            <p><Link className="btn btn-primary" href={`/${lang}/pricing`}>{t.dash.upgrade} <IconArrow /></Link></p>
          </>
        ) : weakest ? (
          <>
            <h2 className="text-3xl">{t.dash.weakTitle} : {nameOf(weakest.code)}</h2>
            <p>{t.dash.weakHint.replace("{p}", String(weakest.pct)).replace("{n}", String(THEME_SESSION_SIZE))}</p>
            {trainForm(weakest.code, t.session.start, "btn btn-primary")}
          </>
        ) : (
          <>
            <h2 className="text-3xl">{answeredAny ? t.dash.keepTitle : t.dash.firstTitle}</h2>
            <p>{t.dash.firstHint}</p>
            {trainForm(null, t.session.start, "btn btn-primary")}
          </>
        )}
      </div>

      <div className="card stack">
        <h2 className="text-2xl">{t.dash.where}</h2>
        {stats.readiness ? (
          <div className="stack">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-5xl font-semibold">{stats.readiness.average}%</span>
              <span className="font-bold">{t.dash.ready}</span>
            </p>
            <progress className={`bar bar-lg ${gap <= 0 ? "bar-navy" : "bar-orange"}`} max={100} value={stats.readiness.average} />
            <p className="font-bold">
              {gap <= 0
                ? t.dash.above.replace("{p}", String(stats.readiness.passPercent))
                : (gap === 1 ? t.dash.gapOne : t.dash.gap).replace("{n}", String(gap)).replace("{p}", String(stats.readiness.passPercent))}
            </p>
            <p className="muted text-sm">{stats.readiness.exams === 1 ? t.dash.readyHintOne : t.dash.readyHint.replace("{n}", String(stats.readiness.exams))}</p>
          </div>
        ) : (
          <p className="muted">{t.dash.readyNone}</p>
        )}
        {themes.length > 0 && (
          <div className="mt-2 border-t-2 border-navy pt-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-2xl">{t.dash.quickTitle}</h3>
              <span className="tag tag-orange">{t.dash.quickTag.replace("{n}", String(THEME_SESSION_SIZE))}</span>
            </div>
            <p className="mt-1">{t.dash.quickHint}</p>
          </div>
        )}
        {themes.length > 0 && (
          <ul className="stack">
            {themes.map((d) => (
              <li key={d.code} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="flex justify-between gap-3 text-sm font-bold">
                    <span>{nameOf(d.code)}</span>
                    <span>{d.pct === null ? t.dash.notStarted : `${d.pct}% · ${d.total} ${t.dash.answered}`}</span>
                  </div>
                  <progress className="bar" max={100} value={d.pct ?? 0} />
                </div>
                {trainForm(d.code, t.dash.train, "btn btn-light btn-sm")}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link className="card card-flat flex items-center gap-3 no-underline hover:bg-sky" href={`/${lang}/practice`}>
          <IconTank className="w-8 h-8 flex-none" />
          <span><span className="block font-bold">{t.dash.free}</span><span className="block text-sm">{t.dash.freeHint}</span></span>
        </Link>
        <Link className="card card-flat flex items-center gap-3 no-underline hover:bg-sky" href={`/${lang}/exam`}>
          <IconClock className="w-8 h-8 flex-none" />
          <span><span className="block font-bold">{t.dash.exam}</span><span className="block text-sm">{t.dash.examHint}</span></span>
        </Link>
        {stats.mistakes > 0 ? (
          <form action={startPracticeAction} className="contents">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="size" value="20" />
            <input type="hidden" name="mistakes" value="1" />
            <button type="submit" className="card card-flat flex items-center gap-3 text-start hover:bg-sky cursor-pointer">
              <IconRepeat className="w-8 h-8 flex-none" />
              <span><span className="block font-bold">{t.dash.mistakes} ({stats.mistakes})</span><span className="block text-sm">{t.dash.mistakesHint}</span></span>
            </button>
          </form>
        ) : (
          <div className="card card-flat flex items-center gap-3 opacity-70">
            <IconRepeat className="w-8 h-8 flex-none" />
            <span><span className="block font-bold">{t.dash.mistakes}</span><span className="block text-sm">{t.dash.noMistakes}</span></span>
          </div>
        )}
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
