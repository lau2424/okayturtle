import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Article, Block } from "@/lib/guide";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { Turtle } from "@/components/Turtle";
import { IconArrow } from "@/components/icons";

/** Seul balisage accepté dans le texte des articles : **gras**. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}</>;
}

export function minutesLabel(t: Dictionary, minutes: number): string {
  return t.guide.minutes.replace("{n}", String(minutes));
}

export function GuideCard({ article, lang, t, priority = false }: { article: Article; lang: string; t: Dictionary; priority?: boolean }) {
  return (
    <article className="card card-flat p-0 overflow-hidden flex flex-col">
      <Link href={`/${lang}/guide/${article.slug}`} className="no-underline flex flex-col h-full group">
        <Image
          src={article.image.src}
          alt={article.imageAlt}
          sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw"
          placeholder="blur"
          priority={priority}
          className="w-full h-auto aspect-video object-cover border-b-[2.5px] border-navy"
        />
        <div className="stack p-5 flex-1 flex flex-col">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="tag tag-sky">{article.category}</span>
            <span className="muted">{minutesLabel(t, article.minutes)}</span>
          </p>
          <h3 className="text-xl group-hover:underline underline-offset-4 decoration-2">{article.title}</h3>
          <p className="muted flex-1">{article.excerpt}</p>
          <p className="font-bold inline-flex items-center gap-1.5">{t.guide.read} <IconArrow className="w-5 h-5" /></p>
        </div>
      </Link>
    </article>
  );
}

function GuideCta({ title, text, lang, t }: { title: string; text: string; lang: string; t: Dictionary }) {
  return (
    <aside className="card card-sky grid gap-4 sm:grid-cols-[auto_1fr] items-center my-8">
      <Turtle mood="happy" className="w-28 mx-auto" />
      <div className="stack">
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p>{text}</p>
        <p className="flex flex-wrap gap-3">
          <Link className="btn btn-primary" href={`/${lang}/start`}>{t.guide.ctaButton} <IconArrow /></Link>
          <Link className="btn btn-light" href={`/${lang}/pricing`}>{t.guide.ctaSecondary}</Link>
        </p>
      </div>
    </aside>
  );
}

function BlockView({ block, lang, t }: { block: Block; lang: string; t: Dictionary }): ReactNode {
  switch (block.type) {
    case "p":
      return <p><Inline text={block.text} /></p>;
    case "h2":
      return <h2 className="pt-4">{block.text}</h2>;
    case "h3":
      return <h3 className="text-xl pt-2">{block.text}</h3>;
    case "ul":
      return (
        <ul className="list-disc ps-6 space-y-2 marker:text-orange">
          {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
        </ul>
      );
    case "ol":
      return (
        <ol className="list-decimal ps-6 space-y-2 marker:font-bold">
          {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
        </ol>
      );
    case "tip":
      return (
        <aside className="card card-peach card-flat stack">
          <p className="font-display text-lg font-semibold">{block.title}</p>
          <p><Inline text={block.text} /></p>
        </aside>
      );
    case "calc":
      return (
        <figure className="rounded-2xl border-2 border-dashed border-navy bg-paper p-4 stack">
          <figcaption className="font-bold">{block.title}</figcaption>
          <div className="font-mono text-[0.95rem] space-y-1" dir="ltr">
            {block.lines.map((line, i) => <p key={i}>{line}</p>)}
          </div>
        </figure>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr>{block.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>{row.map((cell, j) => (j === 0 ? <th key={j} scope="row" className="whitespace-normal">{cell}</th> : <td key={j}>{cell}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "cta":
      return <GuideCta title={block.title} text={block.text} lang={lang} t={t} />;
  }
}

export function ArticleBody({ article, lang, t }: { article: Article; lang: string; t: Dictionary }) {
  return (
    <div className="stack text-[1.08rem]">
      {article.blocks.map((block, i) => <BlockView key={i} block={block} lang={lang} t={t} />)}
    </div>
  );
}

export function PhotoCredit({ article, t }: { article: Article; t: Dictionary }) {
  const { author, license, licenseUrl, sourceUrl } = article.image;
  return (
    <figcaption className="text-xs muted pt-2">
      {t.guide.photo} <a className="underline" href={sourceUrl} rel="noopener noreferrer" target="_blank">{author}</a>
      {" · "}
      {licenseUrl ? <a className="underline" href={licenseUrl} rel="noopener noreferrer license" target="_blank">{license}</a> : license}
      {" · Wikimedia Commons"}
    </figcaption>
  );
}
