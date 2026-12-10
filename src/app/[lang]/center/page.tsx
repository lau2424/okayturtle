import type { Metadata } from "next";
import Link from "next/link";
import { pageContext, formatDate } from "@/lib/page";
import { getCurrentUser, type CurrentUser } from "@/lib/dal/auth";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { getMyCenter, getMyCenterId } from "@/lib/dal/centers";
import { getCenterStock } from "@/lib/dal/center-stock";
import { listMyCenterOrders } from "@/lib/dal/center-billing";
import { listCenterStudents } from "@/lib/dal/center-students";
import { adminEmails } from "@/lib/config";
import { countryOptions } from "@/lib/profile";
import { localeNames, translatedLocales } from "@/lib/i18n/config";
import { centerLoginAction } from "../../center-actions";
import { CenterApplyForm, CenterSettingsForm, CloseCenterForm } from "@/components/CenterForms";
import { Turtle } from "@/components/Turtle";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  // Visiteur : la page présente l'offre aux centres. Connecté : c'est l'espace du gérant.
  const user = await getCurrentUser();
  return { title: user ? t.center.title : t.seo.centerTitle, description: t.center.intro };
}

export default async function CenterPage({
  params, searchParams,
}: { params: Promise<{ lang: string }>; searchParams: Promise<{ m?: string; n?: string; c?: string }> }) {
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
        {center.status === "suspended" && <SuspendedRefunds lang={lang} c={c} user={user} q={await searchParams} />}
        {center.status !== "closed" && <CloseCard lang={lang} c={c} error={t.errors.generic} />}
      </section>
    );
  }

  // Centre validé : tableau de bord.
  const centerId = await getMyCenterId(user.id);
  const [stock, orders, students] = await Promise.all([getCenterStock(centerId!), listMyCenterOrders(user), listCenterStudents(centerId!)]);
  const activeStudents = students.filter((s) => s.offeredActive).length;
  const tiers = [["divemaster", t.pricing.dm], ["instructor", t.pricing.instructor]] as const;
  const tierName = (k: string) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);
  const q = await searchParams;
  const count = (v?: string) => String(Math.max(0, Math.min(10_000, Number(v) || 0)));
  const notice = q.m === "refund-ok"
    ? `${c.refundOk.replace("{n}", count(q.n))}${Number(q.c) > 0 ? ` ${c.refundOkCancelled.replace("{n}", count(q.c))}` : ""}`
    : q.m === "refund-pending" ? c.refundPending.replace("{n}", count(q.n))
    : null;
  const warn = q.m === "refund-failed" ? c.refundFailed : q.m === "refund-none" ? c.refundNone : null;
  return (
    <section className="shell stack-lg pt-4">
      <p className="muted">{c.title}</p>
      <h1>{center.name}</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {warn && <p className="notice notice-warn" role="alert">{warn}</p>}
      <div className="card stack">
        <h2 className="text-2xl">{c.stockTitle}</h2>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>{c.tier}</th><th>{c.stock}</th><th>{c.pendingCol}</th><th>{c.available}</th></tr></thead>
            <tbody>
              {tiers.map(([key, label]) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>
                    {stock[key].stock}
                    {stock[key].nextExpiry && <span className="block text-sm muted">{c.nextExpiry.replace("{date}", formatDate(stock[key].nextExpiry!, lang))}</span>}
                  </td>
                  <td>{stock[key].pending}</td>
                  <td>{stock[key].available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>{c.activeStudents.replace("{n}", String(activeStudents))}</p>
        <p className="flex flex-wrap gap-2">
          <Link className="btn btn-primary" href={`/${lang}/center/buy`}>{c.buy}</Link>
          <Link className="btn btn-light" href={`/${lang}/center/invite`}>{c.invite}</Link>
          <Link className="btn btn-light" href={`/${lang}/center/students`}>{c.studentsLink}</Link>
        </p>
      </div>
      <div className="card card-flat stack">
        <h2 className="text-2xl">{c.purchasesTitle}</h2>
        {orders.length === 0 ? (
          <p className="muted">{c.noPurchase}</p>
        ) : (
          // Une liste plutôt qu'un tableau : sur un téléphone, toutes les colonnes et le lien de remboursement restent visibles.
          <ul className="divide-y divide-navy/20">
            {orders.map((o) => (
              <li key={o.publicId} className="py-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex flex-col gap-1">
                  <p className="font-bold">{c.pack.replace("{n}", String(o.packSize))} · {tierName(o.tier)}</p>
                  <p className="text-sm">
                    {c.colDate}{c.sep}{o.paidAt ? formatDate(o.paidAt, lang) : "—"}
                    {" · "}{c.colUsed}{c.sep}{o.used}
                    {" · "}{c.colLeft}{c.sep}{o.remaining}
                    {o.refunding > 0 && <> · {c.refundingNote.replace("{n}", String(o.refunding))}</>}
                    {o.refunded > 0 && <> · {c.refundedNote.replace("{n}", String(o.refunded))}</>}
                    {o.status === "disputed" && <> · {c.disputed}</>}
                  </p>
                  <p className="text-sm muted">
                    {c.colExpires} {o.expiresAt ? formatDate(o.expiresAt, lang) : "—"}{o.expired && <> · {c.expired}</>}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-1 text-sm">
                  {o.hasInvoice && <a className="link" href={`/api/center/invoice/${o.publicId}`} target="_blank" rel="noopener">{c.invoice}</a>}
                  {o.refundable > 0 && o.refundUntil && (
                    <>
                      <Link className="link" href={`/${lang}/center/refund?order=${o.publicId}`} aria-label={c.refundCtaAria.replace("{date}", o.paidAt ? formatDate(o.paidAt, lang) : "")}>
                        {c.refundCta.replace("{n}", String(o.refundable))}
                      </Link>
                      <span className="muted">{c.refundUntil.replace("{date}", formatDate(o.refundUntil, lang))}</span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card card-flat stack">
        <h2 className="text-2xl">{c.settingsTitle}</h2>
        <CenterSettingsForm
          lang={lang}
          locales={translatedLocales.map((code) => ({ code, name: localeNames[code] }))}
          values={{ name: center.name, emailLocale: center.emailLocale }}
          labels={{
            name: c.name, emailLocale: c.emailLocale, hint: c.settingsHint, save: c.settingsSave, saved: c.settingsSaved,
            errors: { name: c.errName, limited: c.errLimited, generic: t.errors.generic },
          }}
        />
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

/** Centre suspendu : il garde le droit de se faire rembourser les unités inutilisées de ses lots récents. */
async function SuspendedRefunds({ lang, c, user, q }: { lang: string; c: Dictionary["center"]; user: CurrentUser; q: { m?: string; n?: string } }) {
  const orders = (await listMyCenterOrders(user)).filter((o) => o.refundable > 0 && o.refundUntil);
  const ok = q.m === "refund-ok" ? c.refundOk.replace("{n}", String(Math.max(0, Math.min(10_000, Number(q.n) || 0)))) : null;
  const warn = q.m === "refund-failed" ? c.refundFailed : q.m === "refund-none" ? c.refundNone : q.m === "refund-pending" ? c.refundPending : null;
  if (orders.length === 0 && !ok && !warn) return null;
  return (
    <div className="card stack">
      {ok && <p className="notice" role="status">{ok}</p>}
      {warn && <p className="notice notice-warn" role="alert">{warn}</p>}
      <ul className="flex flex-col gap-2">
        {orders.map((o) => (
          <li key={o.publicId}>
            <Link className="link" href={`/${lang}/center/refund?order=${o.publicId}`} aria-label={c.refundCtaAria.replace("{date}", o.paidAt ? formatDate(o.paidAt, lang) : "")}>
              {c.refundCta.replace("{n}", String(o.refundable))}
            </Link>
            <span className="block text-sm muted">{c.refundUntil.replace("{date}", formatDate(o.refundUntil!, lang))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
