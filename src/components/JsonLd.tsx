import { jsonLd } from "@/lib/seo";

/** Données structurées (schema.org). Bloc de données, jamais exécuté : la CSP ne s'y applique pas. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
