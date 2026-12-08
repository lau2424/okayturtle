import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getLevelSummary, listDomainsForLevel } from "@/lib/dal/catalog";
import { startPracticeAction } from "../../actions";
import { IconArrow } from "@/components/icons";
import { SESSION_SIZES } from "@/lib/config";

export default async function PracticePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ e?: string }> }) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const level = await getLevelSummary(user.levelId);
  if (!level) redirect(`/${lang}/start`);
  const domainList = await listDomainsForLevel(level.levelId);
  const domains = t.domains as Record<string, string>;
  const { e } = await searchParams;
  const message = e === "quota" ? t.session.quotaReached : e === "limited" ? t.login.rateLimited : e ? t.session.noQuestions : null;

  return (
    <section className="shell narrow pt-4">
      <form action={startPracticeAction} className="card stack">
        <input type="hidden" name="lang" value={lang} />
        <h1 className="text-3xl">{t.session.newTitle}</h1>
        {message && (
          <p className="notice notice-warn" role="alert">
            {message} {e === "quota" && <Link className="link" href={`/${lang}/pricing`}>{t.dash.upgrade}</Link>}
          </p>
        )}
        <fieldset className="stack">
          <legend className="label">{t.session.size}</legend>
          <div className="flex gap-3">
            {SESSION_SIZES.map((n) => (
              <label key={n} className="flex-1">
                <input className="peer sr-only" type="radio" name="size" value={n} defaultChecked={n === 20} />
                <span className="btn btn-light btn-block peer-checked:bg-navy peer-checked:text-white">{n}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="domain">{t.session.domain}</label>
          <select className="field" id="domain" name="domain" defaultValue="">
            <option value="">{t.session.allDomains}</option>
            {domainList.map((d) => (
              <option key={d.code} value={d.code}>{domains[d.code] ?? d.code}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" type="submit">{t.session.start} <IconArrow /></button>
      </form>
    </section>
  );
}
