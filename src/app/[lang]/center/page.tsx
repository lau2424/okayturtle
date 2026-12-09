import type { Metadata } from "next";
import { pageContext } from "@/lib/page";
import { getCurrentUser } from "@/lib/dal/auth";
import { getMyCenter } from "@/lib/dal/centers";
import { adminEmails } from "@/lib/config";
import { countryOptions } from "@/lib/profile";
import { localeNames, translatedLocales } from "@/lib/i18n/config";
import { centerLoginAction } from "../../center-actions";
import { CenterApplyForm, CloseCenterForm } from "@/components/CenterForms";
import { Turtle } from "@/components/Turtle";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.title };
}

export default async function CenterPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await getCurrentUser();

  // Visiteur : présentation, puis connexion. Le retour sur cette page se fait après le lien magique.
  if (!user) {
    return (
      <section className="shell narrow stack-lg pt-4">
        <Turtle mood="think" className="w-28" />
        <h1>{c.introTitle}</h1>
        <p>{c.intro}</p>
        <p className="muted">{c.loginFirst}</p>
        <form action={centerLoginAction}>
          <input type="hidden" name="lang" value={lang} />
          <button className="btn btn-primary" type="submit">{c.loginCta}</button>
        </form>
      </section>
    );
  }

  if (user.role === "admin" || adminEmails().includes(user.email)) {
    return (
      <section className="shell narrow stack-lg pt-4">
        <h1>{c.title}</h1>
        <p className="notice notice-warn">{c.adminRefused}</p>
      </section>
    );
  }

  const center = await getMyCenter(user.id);
  const applyForm = (submit: string) => (
    <CenterApplyForm
      lang={lang}
      countries={countryOptions(lang)}
      locales={translatedLocales.map((code) => ({ code, name: localeNames[code] }))}
      values={{
        name: center?.name ?? "",
        country: center?.country ?? "",
        vatNumber: center?.vatNumber ?? "",
        website: center?.website ?? "",
        emailLocale: center?.emailLocale ?? (translatedLocales.includes(lang) ? lang : "en"),
      }}
      termsHref={`/${lang}/legal/centers`}
      labels={{
        name: c.name, country: c.country, vat: c.vat, website: c.website, emailLocale: c.emailLocale, terms: c.terms, termsLink: c.termsLink, submit,
        errors: {
          name: c.errName, country: c.errCountry, vat: c.errVat, website: c.errWebsite, terms: c.errTerms, exists: c.errExists,
          limited: c.errLimited, admin: c.adminRefused, generic: t.errors.generic,
        },
      }}
    />
  );

  if (!center) {
    return (
      <section className="shell narrow stack-lg pt-4">
        <h1>{c.introTitle}</h1>
        <p>{c.intro}</p>
        <div className="card stack">
          <h2 className="text-2xl">{c.applyTitle}</h2>
          <p className="muted">{c.applyHint}</p>
          {applyForm(c.submit)}
        </div>
      </section>
    );
  }

  const reason = center.reviewNote && (<p><span className="font-bold">{c.reason}</span> {center.reviewNote}</p>);

  if (center.status === "pending" || center.status === "refused" || center.status === "suspended" || center.status === "closed") {
    const copy = {
      pending: [c.pendingTitle, c.pending],
      refused: [c.refusedTitle, c.refused],
      suspended: [c.suspendedTitle, c.suspended],
      closed: [c.closedTitle, c.closed],
    }[center.status];
    return (
      <section className="shell narrow stack-lg pt-4">
        <p className="muted">{center.name}</p>
        <h1>{copy[0]}</h1>
        <div className={`card stack ${center.status === "pending" ? "card-sky" : ""}`}>
          <p>{copy[1]}</p>
          {center.status !== "pending" && reason}
        </div>
        {center.status === "refused" && (<div className="card stack">{applyForm(c.resubmit)}</div>)}
        {center.status !== "closed" && <CloseCard lang={lang} c={c} error={t.errors.generic} />}
      </section>
    );
  }

  // Centre validé : tableau de bord. Le stock arrive avec l'achat des lots.
  const tiers = [["divemaster", t.pricing.dm], ["instructor", t.pricing.instructor]] as const;
  return (
    <section className="shell stack-lg pt-4">
      <p className="muted">{c.title}</p>
      <h1>{center.name}</h1>
      <div className="card stack">
        <h2 className="text-2xl">{c.stockTitle}</h2>
        <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>{c.tier}</th><th>{c.stock}</th><th>{c.available}</th></tr></thead>
          <tbody>
            {tiers.map(([key, label]) => (<tr key={key}><td>{label}</td><td>0</td><td>0</td></tr>))}
          </tbody>
        </table>
        </div>
        <p className="flex flex-wrap gap-2">
          <button className="btn btn-primary" type="button" disabled>{c.buy} · {c.soon}</button>
          <button className="btn btn-light" type="button" disabled>{c.invite} · {c.soon}</button>
        </p>
      </div>
      <CloseCard lang={lang} c={c} error={t.errors.generic} />
    </section>
  );
}

function CloseCard({ lang, c, error }: { lang: string; c: { closeTitle: string; closeHint: string; closeConfirm: string; closeCta: string }; error: string }) {
  return (
    <div className="card card-flat stack">
      <h2 className="text-2xl">{c.closeTitle}</h2>
      <CloseCenterForm lang={lang} labels={{ hint: c.closeHint, confirm: c.closeConfirm, cta: c.closeCta, error }} />
    </div>
  );
}
