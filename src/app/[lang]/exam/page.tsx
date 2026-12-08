import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getLevelSummary } from "@/lib/dal/catalog";
import { covers, getAccess } from "@/lib/dal/access";
import { startExamAction } from "../../actions";
import { IconClock, IconFlag, IconLock, IconShell } from "@/components/icons";

export default async function ExamPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ e?: string }> }) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const level = await getLevelSummary(user.levelId);
  if (!level) redirect(`/${lang}/start`);
  const access = await getAccess(user.id);
  const full = covers(access, level.tier);
  const { e } = await searchParams;

  return (
    <section className="shell narrow pt-4">
      <div className="card stack">
        <p className="flex flex-wrap gap-2"><span className="tag tag-sky">{level.federationName}</span><span className="tag">{level.levelName}</span></p>
        <h1 className="text-3xl">{t.exam.title}</h1>
        {level.format ? (
          <>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 font-bold">
              <li className="flex items-center gap-1.5"><IconShell className="w-5 h-5" /> {level.format.totalQuestions} {t.start.questions}</li>
              <li className="flex items-center gap-1.5"><IconClock className="w-5 h-5" /> {level.format.durationMinutes} {t.start.minutes}</li>
              <li className="flex items-center gap-1.5"><IconFlag className="w-5 h-5" /> {level.format.passPercent}% {t.start.passMark}</li>
            </ul>
            {level.format.isDemo && <p className="notice notice-warn">{t.start.demoFormat}</p>}
            <p>{t.exam.intro}</p>
          </>
        ) : (
          <p className="notice">{t.start.noFormat}</p>
        )}
        {(e === "unavailable" || e === "limited") && <p className="notice notice-warn" role="alert">{e === "limited" ? t.login.rateLimited : t.exam.unavailable}</p>}
        {!full ? (
          <div className="stack">
            <p className="notice flex items-center gap-2"><IconLock className="w-5 h-5 flex-none" /> {t.exam.locked}</p>
            <p><Link className="btn btn-primary" href={`/${lang}/pricing`}>{t.dash.upgrade}</Link></p>
          </div>
        ) : level.format ? (
          <form action={startExamAction}>
            <input type="hidden" name="lang" value={lang} />
            <button className="btn btn-primary" type="submit">{t.exam.start}</button>
          </form>
        ) : null}
      </div>
    </section>
  );
}
