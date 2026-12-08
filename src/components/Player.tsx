"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { answerAction, finishAction, reportAction } from "@/app/actions";
import type { QuestionView } from "@/lib/dal/attempts";
import { Turtle } from "@/components/Turtle";

export type PlayerLabels = {
  question: string; of: string; submit: string; next: string; finish: string;
  correct: string; incorrect: string; explanation: string;
  fallback: string; demo: string;
  timeLeft: string; examFinish: string; confirmFinish: string; answered: string; prev: string; examNext: string; saved: string;
  reportError: string; reportTranslation: string; reportComment: string; reportProposed: string; reportSend: string; reportThanks: string; reportCancel: string; reportTooMany: string;
  error: string;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function Check() {
  return (<svg viewBox="0 0 24 24" className="mark-icon" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 13q3 2 5 6q4-9 11-14" /></svg>);
}
function Cross() {
  return (<svg viewBox="0 0 24 24" className="mark-icon" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6q6 5 12 12M18 6q-7 6-12 12" /></svg>);
}

function Timer({ deadline, label, onExpire }: { deadline: string; label: string; onExpire: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const s = Math.max(0, Math.round((new Date(deadline).getTime() - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) onExpire();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, onExpire]);
  if (left === null) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <p className={`tag ${left < 120 ? "tag-peach" : "tag-sky"} text-base`} role="timer" aria-live="off">
      {label} <span className="font-display tabular-nums" dir="ltr">{mm}:{ss}</span>
    </p>
  );
}

function ReportBox({ view, lang, l }: { view: QuestionView; lang: string; l: PlayerLabels }) {
  const [kind, setKind] = useState<"content" | "translation" | null>(null);
  const [status, setStatus] = useState<"idle" | "sent" | "limited" | "error">("idle");
  const [pending, start] = useTransition();
  if (status === "sent") return <p className="notice">{l.reportThanks}</p>;
  return (
    <div className="stack text-sm">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="link" onClick={() => setKind("content")}>{l.reportError}</button>
        {view.translationState === "machine" && (
          <button type="button" className="link" onClick={() => setKind("translation")}>{l.reportTranslation}</button>
        )}
      </div>
      {kind && (
        <form
          className="stack notice"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            start(async () => {
              const result = await reportAction({
                questionId: view.questionId,
                kind,
                comment: String(data.get("comment") ?? ""),
                proposedText: String(data.get("proposed") ?? ""),
                locale: lang,
              });
              setStatus(result === "ok" ? "sent" : result === "limited" ? "limited" : "error");
            });
          }}
        >
          <label className="label" htmlFor="report-comment">{l.reportComment}</label>
          <textarea className="field" id="report-comment" name="comment" rows={2} maxLength={1000} required={kind === "content"} />
          {kind === "translation" && (
            <>
              <label className="label" htmlFor="report-proposed">{l.reportProposed}</label>
              <textarea className="field" id="report-proposed" name="proposed" rows={3} maxLength={2000} />
            </>
          )}
          {status === "limited" && <p role="alert">{l.reportTooMany}</p>}
          {status === "error" && <p role="alert">{l.error}</p>}
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" type="submit" disabled={pending}>{l.reportSend}</button>
            <button className="btn btn-light btn-sm" type="button" onClick={() => setKind(null)}>{l.reportCancel}</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function Player({ view, lang, l }: { view: QuestionView; lang: string; l: PlayerLabels }) {
  const router = useRouter();
  const isExam = view.kind === "exam";
  const [selected, setSelected] = useState<string | null>(view.selectedId);
  const [correction, setCorrection] = useState(view.correction);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const resultUrl = `/${lang}/attempt/${view.attemptId}/result`;
  const locked = !isExam && correction !== null;

  function send(choiceId: string) {
    setError(false);
    start(async () => {
      const result = await answerAction({ attemptId: view.attemptId, position: view.position, choiceId, locale: lang });
      if (!result.ok) {
        if (result.reason === "closed") router.replace(resultUrl);
        else setError(true);
        return;
      }
      if (isExam) setSaved(true);
      else {
        setCorrection(result.correction);
        setDone(result.done);
      }
    });
  }

  function pick(choiceId: string) {
    if (locked || pending) return;
    setSelected(choiceId);
    setSaved(false);
    if (isExam) send(choiceId);
  }

  function choiceClass(id: string): string {
    if (correction) {
      if (id === correction.correctId) return "choice choice-right";
      if (id === selected) return "choice choice-wrong";
      return "choice";
    }
    return id === selected ? "choice choice-selected" : "choice";
  }

  return (
    <div className="stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-lg">{l.question} {view.position} {l.of} {view.total}</p>
        {isExam && view.deadlineAt && <Timer deadline={view.deadlineAt} label={l.timeLeft} onExpire={() => router.replace(resultUrl)} />}
      </div>
      <progress className="bar" max={view.total} value={isExam ? view.answeredCount : view.position - (locked ? 0 : 1)} />

      <div className="card stack">
        {view.isMock && <p><span className="tag tag-peach">{l.demo}</span></p>}
        <h1 className="text-2xl leading-snug">{view.stem}</h1>

        {view.translationState === "fallback" && <p className="notice text-sm">{l.fallback}</p>}

        <ul className="stack" role="radiogroup">
          {view.choices.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected === c.id}
                className={choiceClass(c.id)}
                disabled={locked}
                onClick={() => pick(c.id)}
              >
                <span className="choice-letter">{LETTERS[i]}</span>
                <span className="pt-0.5 flex-1">{c.text}</span>
                {correction && c.id === correction.correctId && <span className="choice-mark"><Check /></span>}
                {correction && c.id === selected && c.id !== correction.correctId && <span className="choice-mark"><Cross /></span>}
              </button>
            </li>
          ))}
        </ul>
        {error && <p className="notice notice-warn" role="alert">{l.error}</p>}

        {!isExam && !correction && (
          <button className="btn btn-primary" type="button" disabled={!selected || pending} onClick={() => selected && send(selected)}>
            {l.submit}
          </button>
        )}

        {correction && (
          <div className="stack" aria-live="polite">
            <div className={`verdict-banner ${correction.correct ? "verdict-banner-right" : "verdict-banner-wrong"}`} role="status">
              {correction.correct && (
                <span className="bubbles" aria-hidden="true">
                  <i /><i /><i /><i /><i /><i /><i /><i />
                </span>
              )}
              <Turtle mood={correction.correct ? "happy" : "sad"} className="verdict-turtle" />
              <p className="verdict-title">
                {correction.correct ? <Check /> : <Cross />}
                {correction.correct ? l.correct : l.incorrect}
              </p>
            </div>
            <div className="notice">
              <p className="font-bold">{l.explanation}</p>
              <p>{correction.explanation}</p>
            </div>
            {done ? (
              <Link className="btn btn-primary" href={resultUrl}>{l.finish}</Link>
            ) : view.position >= view.total ? (
              <Link className="btn btn-primary" href={resultUrl}>{l.finish}</Link>
            ) : (
              <button className="btn btn-primary" type="button" onClick={() => router.push(`/${lang}/attempt/${view.attemptId}?n=${view.position + 1}`)}>
                {l.next}
              </button>
            )}
            <ReportBox view={view} lang={lang} l={l} />
          </div>
        )}

        {isExam && (
          <div className="stack">
            <p className="text-sm muted" aria-live="polite">{saved ? l.saved : " "} · {view.answeredCount + (saved && !view.selectedId ? 1 : 0)}/{view.total} {l.answered}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {view.position > 1 && <Link className="btn btn-light btn-sm" href={`/${lang}/attempt/${view.attemptId}?q=${view.position - 1}`}>{l.prev}</Link>}
                {view.position < view.total && <Link className="btn btn-sky btn-sm" href={`/${lang}/attempt/${view.attemptId}?q=${view.position + 1}`}>{l.examNext}</Link>}
              </div>
              <form
                action={finishAction}
                onSubmit={(e) => {
                  if (!window.confirm(l.confirmFinish)) e.preventDefault();
                }}
              >
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="attempt" value={view.attemptId} />
                <button className="btn btn-primary btn-sm" type="submit">{l.examFinish}</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
