import type { Metadata } from "next";
import { pageContext, type LangParams } from "@/lib/page";
import { getArticles } from "@/lib/guide";
import { GuideCard } from "@/components/Guide";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await pageContext(params);
  return { title: t.guide.title, description: t.guide.subtitle };
}

// Le guide est public et gratuit : aucune vérification de compte ici.
export default async function GuidePage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const articles = getArticles(lang);

  return (
    <section className="shell stack-lg pt-4">
      <div className="stack max-w-3xl">
        <p><span className="tag tag-orange">{t.guide.tag}</span></p>
        <h1>{t.guide.title}</h1>
        <p className="text-xl">{t.guide.subtitle}</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article, i) => (
          <GuideCard key={article.slug} article={article} lang={lang} t={t} priority={i < 3} />
        ))}
      </div>
      <p className="notice max-w-3xl">{t.guide.disclaimer}</p>
    </section>
  );
}
