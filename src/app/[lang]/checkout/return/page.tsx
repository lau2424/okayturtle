import Link from "next/link";
import { notFound } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getOrderStatus } from "@/lib/dal/billing";
import { Turtle } from "@/components/Turtle";

// Cette page affiche un état. Elle ne débloque jamais un accès : seul le webhook Stripe le fait.
export default async function ReturnPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ order?: string }> }) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const { order } = await searchParams;
  if (!order || !/^[A-Za-z0-9_-]{16,32}$/.test(order)) notFound();
  const status = await getOrderStatus(user, order);
  if (!status) notFound();

  return (
    <section className="shell narrow pt-6">
      <div className="card card-sky stack text-center">
        <Turtle mood={status === "paid" ? "happy" : "think"} className="w-36 mx-auto bob" />
        <h1 className="text-3xl">{t.checkout.returnTitle}</h1>
        <p>{status === "paid" ? t.checkout.active : status === "failed" ? t.errors.generic : t.checkout.pending}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {status === "pending" && <Link className="btn btn-light" href={`/${lang}/checkout/return?order=${order}`}>{t.checkout.refresh}</Link>}
          <Link className="btn btn-primary" href={`/${lang}/dashboard`}>{t.checkout.goDash}</Link>
        </div>
      </div>
    </section>
  );
}
