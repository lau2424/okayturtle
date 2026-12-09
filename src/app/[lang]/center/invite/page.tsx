import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenter, getMyCenterId } from "@/lib/dal/centers";
import { getCenterStock } from "@/lib/dal/center-stock";
import { listCenterInvitations, listInviteLevels } from "@/lib/dal/center-invitations";
import { localeNames, translatedLocales } from "@/lib/i18n/config";
import { invitationRowAction } from "../../../center-actions";
import { InviteForm } from "@/components/CenterForms";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.inviteTitle };
}

// Écrans C6 (inviter) et C7 (invitations, sans la liste des élèves de l'étape 4).
export default async function InvitePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ m?: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await requireUser(lang);
  const center = await getMyCenter(user.id);
  const centerId = await getMyCenterId(user.id);
  if (!center || center.status !== "approved" || !centerId) redirect(`/${lang}/center`);
  const [stock, levels, invitations] = await Promise.all([getCenterStock(centerId), listInviteLevels(), listCenterInvitations(centerId)]);
  const { m } = await searchParams;
  const notice = { resent: c.resent, cancelled: c.cancelledOk }[m ?? ""];
  const warn = { stock: c.resendStock, "send-failed": c.resendFailed, failed: c.actionFailed, limited: c.errLimited }[m ?? ""];
  const tierName = (k: string) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);
  const stateName: Record<string, string> = {
    pending: c.stPending, expired: c.stExpired, activated: c.stActivated, cancelled: c.stCancelled, failed: c.stFailed,
  };
  const defaultTier = stock.divemaster.available === 0 && stock.instructor.available > 0 ? "instructor" : "divemaster";

  return (
    <section className="shell stack-lg pt-4">
      <p><Link className="link" href={`/${lang}/center`}>{c.backToCenter}</Link></p>
      <div className="card stack max-w-2xl">
        <h1 className="text-3xl">{c.inviteTitle}</h1>
        <p>{c.inviteHint}</p>
        <InviteForm
          lang={lang}
          tiers={[
            { key: "divemaster", name: t.pricing.dm, available: stock.divemaster.available },
            { key: "instructor", name: t.pricing.instructor, available: stock.instructor.available },
          ]}
          levels={levels}
          locales={translatedLocales.map((code) => ({ code, name: localeNames[code] }))}
          defaults={{ tier: defaultTier, locale: center.emailLocale }}
          labels={{
            tier: c.inviteTier, level: c.inviteLevel, levelNone: c.inviteLevelNone, locale: c.inviteLocale, emails: c.inviteEmails,
            submit: c.inviteSubmit, available: c.inviteAvailable, availableOne: c.inviteAvailableOne, sent: c.resultSent, failed: c.resultFailed, rejected: c.resultRejected,
            reasons: { invalid: c.reasonInvalid, duplicate: c.reasonDuplicate, self: c.reasonSelf, pending: c.reasonPending },
            errors: { stock: c.errStock, "too-many": c.errTooMany, empty: c.errEmpty, level: c.errLevel, "not-approved": c.inviteNotApproved, limited: c.errLimited, generic: t.errors.generic },
          }}
        />
      </div>

      <div className="card card-flat stack">
        <h2 className="text-2xl">{c.invitationsTitle}</h2>
        {notice && <p className="notice" role="status">{notice}</p>}
        {warn && <p className="notice notice-warn" role="alert">{warn}</p>}
        {invitations.length === 0 ? (
          <p className="muted">{c.noInvitation}</p>
        ) : (
          // Une liste plutôt qu'un tableau : les adresses sont longues et les boutons doivent rester visibles sur mobile.
          <ul className="divide-y divide-navy/20">
            {invitations.map((i) => (
              <li key={i.publicId} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold break-words">{i.email}</p>
                  <p className="text-sm muted">
                    {tierName(i.tier)}{i.levelName && ` · ${i.levelName}`} · <span className={i.state === "pending" ? "font-bold" : ""}>{stateName[i.state]}</span> · {formatDate(i.sentAt, lang)}
                  </p>
                </div>
                {i.state !== "activated" && i.state !== "cancelled" && (
                  <div className="flex flex-wrap gap-2">
                    <form action={invitationRowAction}>
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="id" value={i.publicId} />
                      <button className="btn btn-light btn-sm" type="submit" name="op" value="resend" aria-label={`${c.resend}${c.sep}${i.email}`}>{c.resend}</button>
                    </form>
                    {i.state !== "expired" && (
                      <form action={invitationRowAction}>
                        <input type="hidden" name="lang" value={lang} />
                        <input type="hidden" name="id" value={i.publicId} />
                        <button className="btn btn-light btn-sm" type="submit" name="op" value="cancel" aria-label={`${c.cancel}${c.sep}${i.email}`}>{c.cancel}</button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
