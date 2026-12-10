import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageContext } from "@/lib/page";
import { legalIdentity } from "@/lib/config";
import { OG_IMAGE, absoluteUrl, ogLocale } from "@/lib/seo";
import { defaultLocale } from "@/lib/i18n/config";
import { LEGAL_DOCS, getLegal, type LegalDoc } from "@/lib/legal";

type Props = { params: Promise<{ lang: string; doc: string }> };

function docOf(value: string): LegalDoc {
  if (!(LEGAL_DOCS as readonly string[]).includes(value)) notFound();
  return value as LegalDoc;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  const name = docOf(doc);
  const title = getLegal(name).title;
  return {
    title,
    description: `${title} of Okay Turtle, the theory exam practice site for Divemaster and Instructor candidates.`,
    // Texte en anglais quelle que soit la langue de l'adresse : une seule adresse de référence, sans variante de langue.
    alternates: { canonical: absoluteUrl(`/${defaultLocale}/legal/${name}`) },
    openGraph: { type: "website", siteName: "Okay Turtle", locale: ogLocale(defaultLocale), url: absoluteUrl(`/${defaultLocale}/legal/${name}`), images: [OG_IMAGE] },
  };
}

export default async function LegalPage({ params }: Props) {
  await pageContext(params);
  const { doc } = await params;
  // Textes légaux en anglais uniquement, quelle que soit la langue de l'interface.
  const page = getLegal(docOf(doc));
  return (
    <section className="shell narrow stack-lg pt-4" lang="en" dir="ltr">
      <h1>{page.title}</h1>
      <p className="text-sm">{page.updated}</p>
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
