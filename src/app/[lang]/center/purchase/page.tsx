import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getMyCenterOrderStatus } from "@/lib/dal/center-billing";
import { Turtle } from "@/components/Turtle";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.center.returnTitle, robots: { index: false } };
}

// Cette page affiche un état. Elle ne crédite jamais de stock : seul le webhook Stripe le fait.
export default async function CenterPurchasePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ order?: string }> }) {
  const { lang, t } = await pageContext(params);
  const c = t.center;
  const user = await requireUser(lang);
  const { order } = await searchParams;
  if (!order || !/^[A-Za-z0-9_-]{16,32}$/.test(order)) notFound();
  const row = await getMyCenterOrderStatus(user, order);
  if (!row) notFound();
  const tier = row.tier === "instructor" ? t.pricing.instructor : t.pricing.dm;
  const message =
    row.status === "paid" || row.status === "disputed"
      ? (row.packSize === 1 ? c.returnPaidOne : c.returnPaid).replace("{n}", String(row.packSize)).replace("{tier}", tier)
      : row.status === "failed" ? c.returnFailed : c.returnPending;

  return (
    <section className="shell narrow pt-6">
      <div className="card card-sky stack text-center">
        <Turtle mood={row.status === "paid" ? "happy" : "think"} className="w-36 mx-auto bob" />
        <h1 className="text-3xl">{c.returnTitle}</h1>
        <p role="status">{message}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {row.status === "pending" && <Link className="btn btn-light" href={`/${lang}/center/purchase?order=${order}`}>{c.refresh}</Link>}
          <Link className="btn btn-primary" href={`/${lang}/center`}>{c.backToCenter}</Link>
        </div>
      </div>
    </section>
  );
}
