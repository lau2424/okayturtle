import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenter, getMyCenterId } from "@/lib/dal/centers";
import { getCenterStock } from "@/lib/dal/center-stock";
import { listCenterStudents } from "@/lib/dal/center-students";
import { ExtendForm } from "@/components/CenterForms";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.studentsTitle };
}

// Écran C7, partie élèves : ceux qui ont activé une invitation du centre, avec prolongation.
// La progression (C8) est sur la fiche de l'élève, seulement avec son accord (règle 32).
export default async function StudentsPage({
  params, searchParams,
}: { params: Promise<{ lang: string }>; searchParams: Promise<{ m?: string; until?: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await requireUser(lang);
  const center = await getMyCenter(user.id);
  const centerId = await getMyCenterId(user.id);
  if (!center || center.status !== "approved" || !centerId) redirect(`/${lang}/center`);
  const [stock, students] = await Promise.all([getCenterStock(centerId), listCenterStudents(centerId)]);
  const { m, until } = await searchParams;
  const untilDate = until && /^\d{4}-\d{2}-\d{2}$/.test(until) ? new Date(until + "T12:00:00Z") : null;
  const notice = m === "extended" && untilDate ? c.extended.replace("{date}", formatDate(untilDate, lang)) : null;
  const warn = m === "stock" ? c.extendNoStock : m === "not-approved" ? c.extendNotApproved : m === "failed" ? c.extendFailed : null;
  const tiers = [
    { key: "divemaster" as const, name: t.pricing.dm, available: stock.divemaster.available },
    { key: "instructor" as const, name: t.pricing.instructor, available: stock.instructor.available },
  ];
  const tierName = (k: string | null) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);

  return (
    <section className="shell stack-lg pt-4">
      <p><Link className="link" href={`/${lang}/center`}>{c.backToCenter}</Link></p>
      <div className="stack max-w-2xl">
        <h1>{c.studentsTitle}</h1>
        <p className="muted">{c.extendHint}</p>
        {notice && <p className="notice" role="status">{notice}</p>}
        {warn && <p className="notice notice-warn" role="alert">{warn}</p>}
      </div>
      <div className="card card-flat stack">
        {students.length === 0 ? (
          <p className="muted">{c.noStudent}</p>
        ) : (
          <ul className="divide-y divide-navy/20">
            {students.map((s) => (
              <li key={s.userPublicId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold break-words">{s.email}</p>
                  <p className="text-sm muted">
                    {s.offeredEndsAt
                      ? `${(s.offeredActive ? c.offeredUntil : c.offeredEnded).replace("{date}", formatDate(s.offeredEndsAt, lang))} · ${tierName(s.offeredTier)}`
                      : c.noOffered}
                    {" · "}{c.since.replace("{date}", formatDate(s.since, lang))}
                    {" · "}{c.unitsUsed.replace("{n}", String(s.unitsUsed))}
                  </p>
                  <p className="text-sm">
                    {s.sharing ? c.sharingOn : c.sharingOff}
                    {" · "}
                    <Link className="link" href={`/${lang}/center/students/${s.userPublicId}`} aria-label={`${s.sharing ? c.progressLink : c.studentInvitations}${c.sep}${s.email}`}>
                      {s.sharing ? c.progressLink : c.studentInvitations}
                    </Link>
                  </p>
                </div>
                {s.extendable && (
                  <ExtendForm lang={lang} student={s.userPublicId} email={s.email} tiers={tiers} labels={{ extend: c.extend, tier: c.extendTier, sep: c.sep }} />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
