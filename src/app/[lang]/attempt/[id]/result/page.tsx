import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getResult } from "@/lib/dal/attempts";
import { STANDARDS_DOMAIN } from "@/lib/dal/catalog";
import { percent } from "@/lib/scoring";
import { Turtle } from "@/components/Turtle";
import { IconCheck, IconCross } from "@/components/icons";
import { ReportBox, type ReportLabels } from "@/components/ReportBox";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default async function ResultPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const user = await requireUser(lang);
  const result = await getResult(user, id, lang);
  if (result === null) notFound();
  if (result === "open") redirect(`/${lang}/attempt/${id}`);
  const domains = t.domains as Record<string, string>;
  const good = result.passed ?? result.percent >= 75;
  const reportLabels: ReportLabels = {
    reportError: t.report.error, reportTranslation: t.report.translation, reportComment: t.report.comment, reportProposed: t.report.proposed,
    reportSend: t.report.send, reportThanks: t.report.thanks, reportCancel: t.report.cancel, reportTooMany: t.report.tooMany, error: t.errors.generic,
  };

  return (
    <section className="shell narrow stack-lg pt-2">
      <div className={`card stack text-center ${good ? "card-sky" : "card-peach"}`}>
        <Turtle mood={good ? "happy" : "sad"} className="w-36 mx-auto" />
        <h1 className="text-3xl">{t.result.title}</h1>
        <p className="font-display text-6xl font-semibold">{result.percent}%</p>
        <p className="font-bold">{result.correct}/{result.total}</p>
        {result.passed !== null && (
          <p>
            <span className={`tag text-base ${result.passed ? "tag-sky" : "tag-peach"}`}>
              {result.passed ? <IconCheck className="w-5 h-5" /> : <IconCross className="w-5 h-5" />}
              {result.passed ? t.result.passed : t.result.failed}
            </span>{" "}
            <span className="muted text-sm">{t.result.passMark} : {result.passPercent}%</span>
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="btn btn-primary" href={`/${lang}/practice`}>{t.result.again}</Link>
          <Link className="btn btn-light" href={`/${lang}/dashboard`}>{t.result.back}</Link>
        </div>
      </div>

      <div className="card card-flat stack">
        <h2 className="text-2xl">{t.result.byDomain}</h2>
        <ul className="stack">
          {result.byDomain.map((d) => (
            <li key={d.code}>
              <div className="flex justify-between gap-3 text-sm font-bold">
                <span>{d.code === STANDARDS_DOMAIN && result.federationName ? `${t.session.standards} ${result.federationName}` : (domains[d.code] ?? d.code)}</span>
                <span>{d.correct}/{d.total}</span>
              </div>
              <progress className="bar" max={100} value={percent(d.correct, d.total)} />
            </li>
          ))}
        </ul>
      </div>

      <div className="stack">
        <h2 className="text-2xl">{t.result.review}</h2>
        {result.items.map((item, index) => (
          <article key={item.position} className="card card-flat stack">
            <p className={`verdict text-lg ${item.isCorrect ? "" : "verdict-wrong"}`}>
              {item.isCorrect ? <IconCheck /> : <IconCross />} {index + 1}. {item.isCorrect ? t.session.correct : t.session.incorrect}
            </p>
            {item.retired && <p className="notice">{t.result.retired}</p>}
            <p className="font-bold">{item.stem}</p>
            <ul className="stack">
              {item.choices.map((c, i) => (
                <li key={i} className={`choice ${c.correct ? "choice-right" : c.selected ? "choice-wrong" : ""}`}>
                  <span className="choice-letter">{LETTERS[i]}</span>
                  <span className="pt-0.5">
                    {c.text}
                    {c.selected && <span className="block text-sm font-bold">{t.result.yourAnswer}</span>}
                    {c.correct && !c.selected && <span className="block text-sm font-bold">{t.result.rightAnswer}</span>}
                  </span>
                </li>
              ))}
            </ul>
            {!item.choices.some((c) => c.selected) && <p className="muted text-sm">{t.result.noAnswer}</p>}
            <p className="notice"><span className="font-bold">{t.session.explanation} : </span>{item.explanation}</p>
            {!item.retired && <ReportBox questionId={item.questionId} canTranslate={item.translated} lang={lang} l={reportLabels} />}
          </article>
        ))}
      </div>
    </section>
  );
}
