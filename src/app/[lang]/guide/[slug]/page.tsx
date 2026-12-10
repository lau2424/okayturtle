import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageContext, formatDate } from "@/lib/page";
import { absoluteUrl, ogLocale, publisherLd } from "@/lib/seo";
import { GUIDE_PUBLISHED, GUIDE_UPDATED } from "@/lib/guide/catalog";
import { JsonLd } from "@/components/JsonLd";
import { getArticle, getArticles, guideLanguage } from "@/lib/guide";
import { ArticleBody, GuideCard, PhotoCredit, minutesLabel } from "@/components/Guide";
import { IconBack } from "@/components/icons";

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, t } = await pageContext(params);
  const { slug } = await params;
  const article = getArticle(lang, slug);
  if (!article) return {};
  return {
    // Titre long : sans le nom du site à la suite, pour ne pas être coupé dans les résultats de recherche.
    title: article.title.length > 46 ? { absolute: article.title } : article.title,
    description: article.excerpt,
    openGraph: {
      type: "article",
      siteName: t.brand.name,
      locale: ogLocale(guideLanguage(lang)),
      url: absoluteUrl(`/${guideLanguage(lang)}/guide/${slug}`),
      title: article.title,
      description: article.excerpt,
      publishedTime: GUIDE_PUBLISHED,
      modifiedTime: GUIDE_UPDATED,
      images: [{ url: absoluteUrl(article.image.src.src), width: article.image.src.width, height: article.image.src.height, alt: article.imageAlt }],
    },
  };
}

// Article du guide : public et gratuit, aucune vérification de compte.
export default async function GuideArticlePage({ params }: Props) {
  const { lang, t } = await pageContext(params);
  const { slug } = await params;
  const article = getArticle(lang, slug);
  if (!article) notFound();

  const all = getArticles(lang);
  const index = all.findIndex((a) => a.slug === slug);
  // Les trois articles suivants, en revenant au début de la liste après le dernier.
  const more = [1, 2, 3].map((k) => all[(index + k) % all.length]);

  const shown = guideLanguage(lang);
  const url = absoluteUrl(`/${shown}/guide/${slug}`);
  const structured = {
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: article.excerpt,
        image: absoluteUrl(article.image.src.src),
        datePublished: GUIDE_PUBLISHED,
        dateModified: GUIDE_UPDATED,
        inLanguage: shown,
        articleSection: article.category,
        mainEntityOfPage: url,
        author: publisherLd(),
        publisher: { "@id": absoluteUrl("/#organization") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t.brand.name, item: absoluteUrl(`/${shown}`) },
          { "@type": "ListItem", position: 2, name: t.guide.title, item: absoluteUrl(`/${shown}/guide`) },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structured} />
      <article className="shell narrow stack-lg pt-4" lang={guideLanguage(lang)}>
        <p>
          <Link className="link inline-flex items-center gap-1.5" href={`/${lang}/guide`}><IconBack className="w-5 h-5" /> {t.guide.back}</Link>
        </p>
        <header className="stack">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="tag tag-orange">{t.guide.tag}</span>
            <span className="tag tag-sky">{article.category}</span>
            <span className="muted">{minutesLabel(t, article.minutes)}</span>
            <span className="muted">· <time dateTime={GUIDE_UPDATED}>{t.guide.updated.replace("{date}", formatDate(GUIDE_UPDATED, shown))}</time></span>
          </p>
          <h1 className="text-[clamp(1.9rem,5vw,2.8rem)]">{article.title}</h1>
          <p className="text-xl">{article.excerpt}</p>
        </header>
        <figure>
          <Image
            src={article.image.src}
            alt={article.imageAlt}
            sizes="(min-width: 768px) 42rem, 100vw"
            placeholder="blur"
            priority
            className="w-full h-auto rounded-[1.75rem] border-[2.5px] border-navy"
          />
          <PhotoCredit article={article} t={t} />
        </figure>
        <ArticleBody article={article} lang={lang} t={t} />
        <p className="notice">{t.guide.disclaimer}</p>
      </article>

      <section className="shell stack-lg pt-14">
        <h2>{t.guide.more}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((a) => <GuideCard key={a.slug} article={a} lang={lang} t={t} />)}
        </div>
      </section>
    </>
  );
}
