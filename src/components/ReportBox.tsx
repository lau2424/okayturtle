"use client";

import { useId, useState, useTransition } from "react";
import { reportAction } from "@/app/actions";

export type ReportLabels = {
  reportError: string; reportTranslation: string; reportComment: string; reportProposed: string; reportSend: string;
  reportThanks: string; reportCancel: string; reportTooMany: string; error: string;
};

export function ReportBox({ questionId, canTranslate, lang, l }: { questionId: string; canTranslate: boolean; lang: string; l: ReportLabels }) {
  const [kind, setKind] = useState<"content" | "translation" | null>(null);
  const [status, setStatus] = useState<"idle" | "sent" | "limited" | "error">("idle");
  const [pending, start] = useTransition();
  const uid = useId();
  if (status === "sent") return <p className="notice">{l.reportThanks}</p>;
  return (
    <div className="stack text-sm">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="link" onClick={() => setKind("content")}>{l.reportError}</button>
        {canTranslate && (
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
                questionId,
                kind,
                comment: String(data.get("comment") ?? ""),
                proposedText: String(data.get("proposed") ?? ""),
                locale: lang,
              });
              setStatus(result === "ok" ? "sent" : result === "limited" ? "limited" : "error");
            });
          }}
        >
          <label className="label" htmlFor={`${uid}-c`}>{l.reportComment}</label>
          <textarea className="field" id={`${uid}-c`} name="comment" rows={2} maxLength={1000} required={kind === "content"} />
          {kind === "translation" && (
            <>
              <label className="label" htmlFor={`${uid}-p`}>{l.reportProposed}</label>
              <textarea className="field" id={`${uid}-p`} name="proposed" rows={3} maxLength={2000} />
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

