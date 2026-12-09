import { notFound, redirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getQuestionView } from "@/lib/dal/attempts";
import { Player, type PlayerLabels } from "@/components/Player";
import { sessionKindLabel } from "@/lib/session-label";

export default async function AttemptPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<{ q?: string; n?: string }>;
}) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const user = await requireUser(lang);
  const { q } = await searchParams;
  const position = q && /^\d{1,3}$/.test(q) ? Number(q) : null;

  // L'accès est vérifié dans la couche de données : la tentative doit appartenir à l'utilisateur.
  const view = await getQuestionView(user, id, position, lang);
  if (!view) notFound();
  if ("finished" in view && view.finished === true && !("stem" in view)) redirect(`/${lang}/attempt/${id}/result`);
  if (!("stem" in view)) notFound();

  // Type de séance annoncé au candidat : une séance d'erreurs ou sur un seul thème peut être plus courte que 20 questions.
  const kind = sessionKindLabel(t, view.kind, view.domainCode);

  const l: PlayerLabels = {
    kind,
    question: t.session.question, of: t.session.of, submit: t.session.submit, next: t.session.next, finish: t.session.finish,
    correct: t.session.correct, incorrect: t.session.incorrect, explanation: t.session.explanation,
    fallback: t.session.fallbackEnglish, demo: t.session.demoData,
    timeLeft: t.exam.timeLeft, examFinish: t.exam.finish, confirmFinish: t.exam.confirmFinish, answered: t.exam.answered, prev: t.exam.prev, examNext: t.exam.next, saved: t.exam.saved,
    reportError: t.report.error, reportTranslation: t.report.translation, reportComment: t.report.comment, reportProposed: t.report.proposed, reportSend: t.report.send, reportThanks: t.report.thanks, reportCancel: t.report.cancel, reportTooMany: t.report.tooMany,
    error: t.errors.generic,
  };

  return (
    <section className="shell narrow pt-2">
      {/* La clé force un état neuf à chaque question. */}
      <Player key={`${view.attemptId}-${view.position}`} view={view} lang={lang} l={l} />
    </section>
  );
}
