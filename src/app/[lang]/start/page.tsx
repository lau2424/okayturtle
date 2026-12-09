import type { Metadata } from "next";
import Link from "next/link";
import { pageContext, type LangParams } from "@/lib/page";
import { listFederations } from "@/lib/dal/catalog";
import { IconArrow } from "@/components/icons";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.start.fedTitle, description: t.start.fedHint };
}

export default async function StartPage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const federations = await listFederations();
  return (
    <section className="shell stack-lg pt-4">
      <div className="stack">
        <h1>{t.start.fedTitle}</h1>
        <p className="muted">{t.start.fedHint}</p>
      </div>
      {/* Noms seuls : aucun logo de fédération. */}
      <ul className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {federations.map((f) => (
          <li key={f.publicId}>
            <Link href={`/${lang}/start/${f.publicId}`} className="card card-flat flex flex-col gap-1 no-underline hover:bg-sky h-full">
              <span className="font-display text-2xl font-semibold">{f.name}</span>
              <span className="muted text-sm">{f.scope}</span>
              {f.standardsReady && <span className="text-sm font-bold">{t.start.standardsReady}</span>}
              <IconArrow className="w-5 h-5 mt-auto self-end" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
