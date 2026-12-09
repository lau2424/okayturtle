import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenter, getMyCenterId } from "@/lib/dal/centers";
import { getStudentProgress } from "@/lib/dal/center-students";
import { STANDARDS_DOMAIN } from "@/lib/dal/catalog";
import { percent } from "@/lib/scoring";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.progressTitle, robots: { index: false } };
}

// Écran C8 : progression d'un élève, seulement si son accord est actif (règles 30 à 32).
// Sans accord, la fonction de lecture ne renvoie aucune donnée de progression : rien ne part vers le navigateur.
export default async function StudentProgressPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const c = t.center;
  const user = await requireUser(lang);
  const center = await getMyCenter(user.id);
  const centerId = await getMyCenterId(user.id);
  // Un centre suspendu ou fermé garde ses lignes, mais ne consulte plus rien.
  if (!center || center.status !== "approved" || !centerId) redirect(`/${lang}/center`);
  const p = await getStudentProgress(centerId, id);
  if (!p) notFound();

  const tierName = (k: string | null) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);
  const stateName = { pending: c.stPending, expired: c.stExpired, activated: c.stActivated, cancelled: c.stCancelled, failed: c.stFailed };
  const domainNames = t.domains as Record<string, string>;

  return (
    <section className="shell stack-lg pt-4">
      <p><Link className="link" href={`/${lang}/center/students`}>{c.studentsTitle}</Link></p>
      <div className="stack max-w-2xl">
        <h1 className="break-words">{p.email}</h1>
        <p className="muted">
          {p.offeredEndsAt
            ? `${(p.offeredActive ? c.offeredUntil : c.offeredEnded).replace("{date}", formatDate(p.offeredEndsAt, lang))} · ${tierName(p.offeredTier)}`
            : c.noOffered}
          {" · "}{c.since.replace("{date}", formatDate(p.since, lang))}
        </p>
      </div>

      {!p.sharing ? (
        <div className="card card-flat stack">
          <h2 className="text-2xl">{c.notSharing}</h2>
          <p className="muted">{c.notSharingHint}</p>
        </div>
      ) : (
        <>
          <div className="card stack">
            <p className="flex flex-wrap items-center gap-2">
              <span className="label">{c.currentLevel}</span>
              {p.level ? (
                <>
                  <span className="tag">{p.level.levelName}</span>
                  <span className="tag tag-sky">{p.level.federationName}</span>
                </>
              ) : (
                <span className="muted">{c.noLevel}</span>
              )}
            </p>
            <p className="muted">{p.lastActivity ? c.lastActivity.replace("{date}", formatDate(p.lastActivity, lang)) : c.noActivity}</p>
            <h2 className="text-2xl">{c.readyTitle}</h2>
            {p.readiness ? (
              <>
                <p className="font-bold" data-ready={p.readiness.average >= p.readiness.passPercent ? "yes" : "no"}>
                  {(p.readiness.average >= p.readiness.passPercent ? (p.readiness.exams === 1 ? c.readyYesOne : c.readyYes) : (p.readiness.exams === 1 ? c.readyNoOne : c.readyNo))
                    .replace("{avg}", String(p.readiness.average))
                    .replace("{n}", String(p.readiness.exams))
                    .replace("{p}", String(p.readiness.passPercent))}
                </p>
                <progress
                  className={`bar bar-lg ${p.readiness.average >= p.readiness.passPercent ? "bar-navy" : "bar-orange"}`}
                  max={100}
                  value={p.readiness.average}
                />
              </>
            ) : (
              <p className="muted">{c.readyNone}</p>
            )}
          </div>

          {p.level && (
            <div className="card card-flat stack">
              <h2 className="text-2xl">{c.domainsTitle}</h2>
              <ul className="stack">
                {p.domains.map((d) => {
                  const pct = d.total > 0 ? percent(d.correct, d.total) : null;
                  const name = d.code === STANDARDS_DOMAIN ? `${t.session.standards} ${p.level!.federationName}` : (domainNames[d.code] ?? d.code);
                  return (
                    <li key={d.code}>
                      <div className="flex justify-between gap-3 text-sm font-bold">
                        <span>{name}</span>
                        <span>{pct === null ? t.dash.notStarted : `${pct}% · ${d.total} ${t.dash.answered}`}</span>
                      </div>
                      <progress className="bar" max={100} value={pct ?? 0} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {p.level && (
            <div className="card card-flat stack">
              <h2 className="text-2xl">{c.examsTitle}</h2>
              {p.exams.length === 0 ? (
                <p className="muted">{c.noExam}</p>
              ) : (
                <ul className="divide-y divide-navy/20">
                  {p.exams.map((e, i) => (
                    <li key={i} className="py-2 flex flex-wrap justify-between gap-2">
                      <span>{formatDate(e.finishedAt, lang)}</span>
                      <span className="font-bold">
                        {e.percent}%{e.passed !== null && <> · {e.passed ? c.examPassed : c.examFailed}</>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {p.invitations.length > 0 && (
        <div className="card card-flat stack">
          <h2 className="text-2xl">{c.studentInvitations}</h2>
          <ul className="divide-y divide-navy/20">
            {p.invitations.map((i, k) => (
              <li key={k} className="py-2 text-sm">
                {tierName(i.tier)} · {stateName[i.state]} · {c.sentOn.replace("{date}", formatDate(i.sentAt, lang))}
                {i.activatedAt && <> · {c.activatedOn.replace("{date}", formatDate(i.activatedAt, lang))}</>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
