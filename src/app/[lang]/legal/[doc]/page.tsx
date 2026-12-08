import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageContext } from "@/lib/page";
import { legalIdentity } from "@/lib/config";
import { LEGAL_DOCS, getLegal, type LegalDoc } from "@/lib/legal";

type Props = { params: Promise<{ lang: string; doc: string }> };

function docOf(value: string): LegalDoc {
  if (!(LEGAL_DOCS as readonly string[]).includes(value)) notFound();
  return value as LegalDoc;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, doc } = await params;
  return { title: getLegal(docOf(doc), lang).title };
}

export default async function LegalPage({ params }: Props) {
  const { lang } = await pageContext(params);
  const { doc } = await params;
  const page = getLegal(docOf(doc), lang);
  return (
    <section className="shell narrow stack-lg pt-4">
      <h1>{page.title}</h1>
      {!legalIdentity().reviewed && <p className="notice notice-warn">{page.draft}</p>}
      {page.sections.map((s) => (
        <div key={s.h} className="stack">
          <h2 className="text-2xl">{s.h}</h2>
          {s.p.map((text, i) => (<p key={i}>{text}</p>))}
        </div>
      ))}
    </section>
  );
}
