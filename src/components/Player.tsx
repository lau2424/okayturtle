"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { answerAction, finishAction } from "@/app/actions";
import type { QuestionView } from "@/lib/dal/attempts";
import { Turtle } from "@/components/Turtle";
import { ReportBox, type ReportLabels } from "@/components/ReportBox";

export type PlayerLabels = {
  question: string; of: string; submit: string; next: string; finish: string;
  correct: string; incorrect: string; explanation: string;
  fallback: string; demo: string;
  /** Type de la séance, affiché au-dessus de la question : « Revoir mes erreurs », « Entraînement · Physique »… */
  kind: string;
  timeLeft: string; examFinish: string; confirmFinish: string; answered: string; prev: string; examNext: string; saved: string;
} & ReportLabels;

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function Check() {
  return (<svg viewBox="0 0 24 24" className="mark-icon" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 13q3 2 5 6q4-9 11-14" /></svg>);
}
function Cross() {
  return (<svg viewBox="0 0 24 24" className="mark-icon" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6q6 5 12 12M18 6q-7 6-12 12" /></svg>);
}

/**
 * Le serveur donne le temps restant. Le décompte utilise une horloge monotone :
 * l'heure réglée sur l'appareil n'a aucun effet, et c'est le serveur qui clôt l'examen.
 */
function Timer({ seconds, label, onExpire }: { seconds: number; label: string; onExpire: () => void }) {
  const [left, setLeft] = useState(seconds);
  const fired = useRef(false);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    const startedAt = performance.now();
    const tick = () => {
      const s = Math.max(0, Math.ceil(seconds - (performance.now() - startedAt) / 1000));
      setLeft(s);
      if (s <= 0 && !fired.current) {
        fired.current = true;
        // Une seconde de marge pour que l'échéance soit aussi passée côté serveur.
        setTimeout(() => expire.current(), 1000);
      }
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [seconds]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <p className={`tag ${left < 120 ? "tag-peach" : "tag-sky"} text-base`} role="timer" aria-live="off">
      {label} <span className="font-display tabular-nums" dir="ltr">{mm}:{ss}</span>
    </p>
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
      let result: Awaited<ReturnType<typeof answerAction>>;
      try {
        result = await answerAction({ attemptId: view.attemptId, position: view.position, choiceId, locale: lang });
      } catch {
        // Réseau coupé ou serveur injoignable : la question reste affichée et le candidat peut réessayer.
        // Sans ce garde-fou, l'erreur remonte et remplace toute la page par l'écran d'erreur générique.
        setError(true);
        return;
      }
      if (!result.ok) {
        if (result.reason === "closed") router.replace(resultUrl);
        else if (result.reason === "quota") router.replace(`/${lang}/pricing?e=quota`);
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

  // Groupe de boutons radio : les flèches déplacent le focus et la sélection.
  function onKeys(e: React.KeyboardEvent<HTMLUListElement>) {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step || locked) return;
    e.preventDefault();
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button[role=radio]")];
    const current = buttons.findIndex((b) => b === document.activeElement);
    const next = buttons[(current + step + buttons.length) % buttons.length];
    next?.focus();
    const id = next?.dataset.choice;
    if (id) pick(id);
  }
  const focusable = selected ?? view.choices[0]?.id;

  return (
    <div className="stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-lg">
          <span className="tag tag-sky font-sans text-sm">{l.kind}</span>
          <span>{l.question} {view.number} {l.of} {view.total}</span>
        </p>
        {isExam && view.remainingSeconds !== null && <Timer seconds={view.remainingSeconds} label={l.timeLeft} onExpire={() => router.replace(resultUrl)} />}
      </div>
      <progress className="bar" max={view.total} value={isExam ? view.answeredCount + (saved && !view.selectedId ? 1 : 0) : view.number - (locked ? 0 : 1)} />

      <div className="card stack">
        {view.isMock && <p><span className="tag tag-peach">{l.demo}</span></p>}
        <h1 className="text-2xl leading-snug">{view.stem}</h1>

        {view.translationState === "fallback" && <p className="notice text-sm">{l.fallback}</p>}

        <ul className="stack" role="radiogroup" aria-label={view.stem} onKeyDown={onKeys}>
          {view.choices.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected === c.id}
                data-choice={c.id}
                tabIndex={c.id === focusable ? 0 : -1}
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
            {done || view.number >= view.total ? (
              <Link className="btn btn-primary" href={resultUrl}>{l.finish}</Link>
            ) : (
              <button className="btn btn-primary" type="button" onClick={() => router.push(`/${lang}/attempt/${view.attemptId}?n=${view.number + 1}`)}>
                {l.next}
              </button>
            )}
            <ReportBox questionId={view.questionId} canTranslate={view.translationState === "machine"} lang={lang} l={l} />
          </div>
        )}

        {isExam && (
          <div className="stack">
            <p className="text-sm muted" aria-live="polite">{saved ? l.saved : " "} · {view.answeredCount + (saved && !view.selectedId ? 1 : 0)}/{view.total} {l.answered}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {view.prevPosition !== null && <Link className="btn btn-light btn-sm" href={`/${lang}/attempt/${view.attemptId}?q=${view.prevPosition}`}>{l.prev}</Link>}
                {view.nextPosition !== null && <Link className="btn btn-sky btn-sm" href={`/${lang}/attempt/${view.attemptId}?q=${view.nextPosition}`}>{l.examNext}</Link>}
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
