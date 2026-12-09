import Link from "next/link";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getLevelSummary } from "@/lib/dal/catalog";
import { getAccess } from "@/lib/dal/access";
import { logoutAction } from "../../actions";
import { DeleteForm, PreferencesForm } from "@/components/AccountForms";
import { ProfileForm } from "@/components/ProfileForm";
import { getProfile, profileLabels } from "@/lib/dal/profile";
import { countryOptions } from "@/lib/profile";
import { getMyCenter } from "@/lib/dal/centers";

export default async function AccountPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const [level, access] = await Promise.all([getLevelSummary(user.levelId), getAccess(user.id)]);
  const { saved } = await searchParams;
  const profile = await getProfile(user);
  const center = await getMyCenter(user.id);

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
        <p>
          <span className="label">{t.account.access}</span>
          {access.tier && access.endsAt ? `${t.account.until.replace("{tier}", access.tier === "instructor" ? t.pricing.instructor : t.pricing.dm)} ${formatDate(access.endsAt, lang)}` : t.account.none}{" "}
          <Link className="link" href={`/${lang}/pricing`}>{t.nav.pricing}</Link>
        </p>
      </div>
      <div className="card card-flat stack">
        <h2 className="text-2xl">{t.account.centerTitle}</h2>
        <p>
          {center && center.status !== "closed"
            ? <Link className="link" href={`/${lang}/center`}>{t.account.centerOpen} · {center.name}</Link>
            : <Link className="link" href={`/${lang}/center`}>{t.account.centerInvite}</Link>}
        </p>
      </div>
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
