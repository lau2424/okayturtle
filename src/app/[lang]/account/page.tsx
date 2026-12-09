import Link from "next/link";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getLevelSummary } from "@/lib/dal/catalog";
import { listMyAccessPeriods, listMyCenters } from "@/lib/dal/center-students";
import { shareAction } from "../../invite-actions";
import { logoutAction } from "../../actions";
import { DeleteForm, PreferencesForm } from "@/components/AccountForms";
import { ProfileForm } from "@/components/ProfileForm";
import { getProfile, profileLabels } from "@/lib/dal/profile";
import { countryOptions } from "@/lib/profile";
import { fill } from "@/lib/fill";
import { getMyCenter } from "@/lib/dal/centers";

export default async function AccountPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const [level, periods, myCenters, profile, center] = await Promise.all([
    getLevelSummary(user.levelId), listMyAccessPeriods(user.id), listMyCenters(user.id), getProfile(user), getMyCenter(user.id),
  ]);
  const tierName = (k: string) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);
  const { saved } = await searchParams;

  return (
    <section className="shell narrow stack-lg pt-2">
      <h1>{t.account.title}</h1>
      {saved && <p className="notice" role="status">{t.account.saved}</p>}
      <div className="card stack">
        <p><span className="label">{t.account.email}</span><span dir="ltr">{user.email}</span></p>
        <p>
          <span className="label">{t.account.level}</span>
          {level ? `${level.federationName} · ${level.levelName}` : "—"}{" "}
          <Link className="link" href={`/${lang}/start`}>{t.dash.changeLevel}</Link>
        </p>
        <div>
          <span className="label">{t.account.access}</span>
          {periods.length === 0 ? (
            <p>{t.account.none} <Link className="link" href={`/${lang}/pricing`}>{t.nav.pricing}</Link></p>
          ) : (
            // Accès en cours et à venir, avec le centre qui l'a offert (écran E7).
            <ul className="flex flex-col gap-2">
              {periods.map((p, i) => (
                <li key={i}>
                  {p.upcoming
                    ? t.account.period.replace("{tier}", tierName(p.tier)).replace("{start}", formatDate(p.startsAt, lang)).replace("{end}", formatDate(p.endsAt, lang))
                    : `${t.account.until.replace("{tier}", tierName(p.tier))} ${formatDate(p.endsAt, lang)}`}
                  {p.upcoming && <span className="tag tag-sky ms-2">{t.account.upcoming}</span>}
                  {p.centerName && <span className="block text-sm muted">{fill(t.account.offeredBy, { center: p.centerName })}</span>}
                </li>
              ))}
              <li><Link className="link" href={`/${lang}/pricing`}>{t.nav.pricing}</Link></li>
            </ul>
          )}
        </div>
      </div>
      {myCenters.length > 0 && (
        <div className="card stack">
          <h2 className="text-2xl">{t.account.centersTitle}</h2>
          <p className="muted">{t.account.centersHint}</p>
          <ul className="stack">
            {myCenters.map((mc) => (
              <li key={mc.centerPublicId} className="flex flex-wrap items-center justify-between gap-2">
                <span>{fill(mc.sharing ? t.account.sharing : t.account.notSharing, { center: mc.name })}</span>
                <form action={shareAction}>
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="center" value={mc.centerPublicId} />
                  <input type="hidden" name="share" value={mc.sharing ? "off" : "on"} />
                  <button className="btn btn-light btn-sm" type="submit" aria-label={`${mc.sharing ? t.account.shareStop : t.account.shareStart}${t.center.sep}${mc.name}`}>
                    {mc.sharing ? t.account.shareStop : t.account.shareStart}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* Un centre fermé ne se rouvre pas : plus de lien vers l'espace centre pour ce compte. */}
      {center?.status !== "closed" && (
        <div className="card card-flat stack">
          <h2 className="text-2xl">{t.account.centerTitle}</h2>
          <p>
            {center
              ? <Link className="link" href={`/${lang}/center`}>{t.account.centerOpen} · {center.name}</Link>
              : <Link className="link" href={`/${lang}/center`}>{t.account.centerInvite}</Link>}
          </p>
        </div>
      )}
      <div className="card card-sky">
        <PreferencesForm lang={lang} units={user.units} labels={{ language: t.account.language, soon: t.nav.soon, units: t.account.units, metric: t.account.metric, imperial: t.account.imperial, save: t.account.save, error: t.errors.generic }} />
      </div>
      <div className="card stack">
        <h2 className="text-2xl">{t.profile.title}</h2>
        <ProfileForm lang={lang} mode="account" values={profile} countries={countryOptions(lang)} l={profileLabels(t, "account")} />
      </div>
      <form action={logoutAction}>
        <input type="hidden" name="lang" value={lang} />
        <button className="btn btn-light" type="submit">{t.nav.logout}</button>
      </form>
      <div className="card card-flat stack">
        <h2 className="text-2xl">{t.account.exportTitle}</h2>
        <p>{t.account.exportHint}</p>
        {/* Lien simple : le fichier est servi au compte connecté, par son cookie de session. */}
        <p><a className="btn btn-light btn-sm" href="/api/account/export" download>{t.account.exportCta}</a></p>
      </div>
      <div className="card card-flat stack">
        <h2 className="text-2xl">{t.account.deleteTitle}</h2>
        <DeleteForm lang={lang} labels={{ hint: t.account.deleteHint, confirm: t.account.deleteConfirm, cta: t.account.deleteCta, error: t.errors.generic, center: t.account.deleteCenter }} />
      </div>
    </section>
  );
}
