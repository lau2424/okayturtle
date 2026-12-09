import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatDate } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenter, getMyCenterId } from "@/lib/dal/centers";
import { previewRefund } from "@/lib/dal/center-refunds";
import { RefundForm } from "@/components/CenterForms";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.refundTitle, robots: { index: false } };
}

// Confirmation du remboursement d'un lot (C9, règles 34 et 37) : unités, montant, et invitations qui seraient annulées.
export default async function RefundPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ order?: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await requireUser(lang);
  const center = await getMyCenter(user.id);
  const centerId = await getMyCenterId(user.id);
  // Un centre suspendu peut encore se faire rembourser ses unités inutilisées.
  if (!center || (center.status !== "approved" && center.status !== "suspended") || !centerId) redirect(`/${lang}/center`);
  const { order } = await searchParams;
  const p = order ? await previewRefund(centerId, order) : null;
  const tierName = (k: string) => (k === "instructor" ? t.pricing.instructor : t.pricing.dm);
  const money = (cents: number, currency: string) => new Intl.NumberFormat(lang, { style: "currency", currency }).format(cents / 100);

  return (
    <section className="shell narrow stack-lg pt-4">
      <p><Link className="link" href={`/${lang}/center`}>{c.backToCenter}</Link></p>
      <h1>{c.refundTitle}</h1>
      {!p ? (
        <p className="notice notice-warn" role="alert">{c.refundNone}</p>
      ) : (
        <div className="card stack">
          <p className="font-bold">
            {(p.units === 1 ? c.refundIntroOne : c.refundIntro).replace("{n}", String(p.units)).replace("{tier}", tierName(p.tier)).replace("{amount}", money(p.amountCents, p.currency))}
          </p>
          <p className="muted">{c.refundDeadline.replace("{date}", formatDate(p.refundUntil, lang))}</p>
          {p.cancelInvitations > 0 && (
            <p className="notice notice-warn" role="alert">{(p.cancelInvitations === 1 ? c.refundCancelWarnOne : c.refundCancelWarn).replace("{n}", String(p.cancelInvitations))}</p>
          )}
          <RefundForm lang={lang} order={p.orderPublicId} label={c.refundConfirm} />
        </div>
      )}
    </section>
  );
}
