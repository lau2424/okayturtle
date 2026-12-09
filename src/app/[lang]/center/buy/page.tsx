import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageContext, formatAmount } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenter } from "@/lib/dal/centers";
import { paymentsMode } from "@/lib/dal/stripe-client";
import { CENTER_CURRENCY, PACK_DISCOUNT_PERCENT, PACK_SIZES, packTotalCents, unitPriceCents } from "@/lib/center-offers";
import { buyPackAction } from "../../../center-actions";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.buyTitle };
}

export default async function BuyPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ e?: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await requireUser(lang);
  const center = await getMyCenter(user.id);
  if (!center || center.status !== "approved") redirect(`/${lang}/center`);
  const mode = paymentsMode();
  const { e } = await searchParams;
  const error = e === "off" ? c.payOff : e === "limited" ? c.errLimited : e === "not-approved" ? c.notApproved : e ? t.errors.generic : null;
  const money = (cents: number) => formatAmount(cents, CENTER_CURRENCY, lang);
  const tiers = [
    { key: "divemaster" as const, name: t.pricing.dm, tone: "card-sky" },
    { key: "instructor" as const, name: t.pricing.instructor, tone: "card-peach" },
  ];

  return (
    <section className="shell stack-lg pt-4">
      <p><Link className="link" href={`/${lang}/center`}>{c.backToCenter}</Link></p>
      <div className="stack max-w-2xl">
        <h1>{c.buyTitle}</h1>
        <p>{c.buyHint}</p>
        <p className="muted">{c.taxNote}</p>
        {mode === "fake" && <p className="notice notice-warn">{c.payFake}</p>}
        {mode === "off" && <p className="notice">{c.payOff}</p>}
        {error && <p className="notice notice-warn" role="alert">{error}</p>}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {tiers.map((tier) => (
          <article key={tier.key} className={`card ${tier.tone} stack`}>
            <h2>{tier.name}</h2>
            <ul className="stack">
              {PACK_SIZES.map((size) => (
                <li key={size} className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-navy/20 pb-3">
                  <div>
                    <p className="font-display text-xl font-semibold">
                      {c.pack.replace("{n}", String(size))}{" "}
                      {PACK_DISCOUNT_PERCENT[size] > 0 && <span className="tag tag-orange">{c.discount.replace("{p}", String(PACK_DISCOUNT_PERCENT[size]))}</span>}
                    </p>
                    <p className="text-sm">{c.perUnit.replace("{price}", money(unitPriceCents(tier.key, size)))}</p>
                  </div>
                  <form action={buyPackAction} className="flex items-center gap-3">
                    <input type="hidden" name="lang" value={lang} />
                    <input type="hidden" name="tier" value={tier.key} />
                    <input type="hidden" name="size" value={size} />
                    <span className="font-bold">{c.total.replace("{price}", money(packTotalCents(tier.key, size)))}</span>
                    <button className="btn btn-primary btn-sm" type="submit" disabled={mode === "off"} aria-label={`${c.choose} : ${tier.name}, ${c.pack.replace("{n}", String(size))}`}>{c.choose}</button>
                  </form>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
