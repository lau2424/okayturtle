import Link from "next/link";
import { pageContext, formatDate, formatPrice, type LangParams } from "@/lib/page";
import { getCurrentUser } from "@/lib/dal/auth";
import { getAccess } from "@/lib/dal/access";
import { paymentsMode } from "@/lib/dal/billing";
import { OFFERS } from "@/lib/offers";
import { CheckoutForm } from "@/components/CheckoutForm";
import { IconCheck } from "@/components/icons";

export default async function PricingPage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const user = await getCurrentUser();
  const access = user ? await getAccess(user.id) : null;
  const mode = paymentsMode();
  const features = [t.pricing.f1, t.pricing.f2, t.pricing.f3, t.pricing.f4];
  const tiers = [
    { key: "divemaster" as const, name: t.pricing.dm, desc: t.pricing.dmDesc, tone: "card-sky" },
    { key: "instructor" as const, name: t.pricing.instructor, desc: t.pricing.instructorDesc, tone: "card-peach" },
  ];

  return (
    <section className="shell stack-lg pt-4">
      <div className="stack max-w-2xl">
        <h1>{t.pricing.title}</h1>
        <p className="text-xl">{t.pricing.subtitle}</p>
        {access?.endsAt && <p className="tag tag-orange">{t.pricing.current} {formatDate(access.endsAt, lang)}</p>}
        {mode === "fake" && <p className="notice notice-warn">{t.pricing.fake}</p>}
        {mode === "off" && <p className="notice">{t.pricing.notConfigured}</p>}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {tiers.map((tier) => {
          const owned = access?.tier === tier.key;
          return (
            <article key={tier.key} className={`card ${tier.tone} stack`}>
              <h2>{tier.name}</h2>
              <p>
                <span className="font-display text-6xl font-semibold">{formatPrice(OFFERS[tier.key].amountCents, OFFERS[tier.key].currency, lang)}</span>{" "}
                <span className="font-bold">{t.pricing.month}</span>
              </p>
              <p>{tier.desc}</p>
              <ul className="stack">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2"><IconCheck className="w-5 h-5 mt-1 flex-none" /> {f}</li>
                ))}
              </ul>
              {user ? (
                <CheckoutForm
                  lang={lang}
                  tier={tier.key}
                  labels={{ buy: owned ? t.pricing.extend : t.pricing.buy, waiver: t.pricing.waiver, waiverRequired: t.pricing.waiverRequired, off: t.pricing.notConfigured, generic: t.errors.generic }}
                />
              ) : (
                <Link className="btn btn-primary" href={`/${lang}/login`}>{t.pricing.needLogin}</Link>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
