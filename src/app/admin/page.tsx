import Link from "next/link";
import { listReports } from "@/lib/dal/admin";
import { applyProposalAction, questionStatusAction, resolveReportAction } from "./actions";
import { LocalTime } from "@/components/LocalTime";

export default async function ReportsPage() {
  const reports = await listReports("open");
  return (
    <>
      <h1 className="text-3xl">Signalements ouverts ({reports.length})</h1>
      {reports.length === 0 && <p className="card card-flat">Aucun signalement en attente.</p>}
      {reports.map((r) => (
        <article key={r.publicId} className="card card-flat stack">
          <p className="flex flex-wrap gap-2 text-sm">
            <span className={`tag ${r.kind === "translation" ? "tag-sky" : "tag-peach"}`}>{r.kind === "translation" ? "Traduction" : "Erreur de fond"}</span>
            <span className="tag">{r.locale}</span>
            <span className="tag">question : {r.questionStatus}</span>
            <span className="muted"><LocalTime iso={r.createdAt.toISOString()} lang="fr" time /> · <span dir="ltr">{r.email}</span></span>
          </p>
          <p><span className="font-bold">Anglais : </span>{r.stemEn}</p>
          {r.locale !== "en" && <p><span className="font-bold">Texte en ligne ({r.locale}) : </span>{r.stemLocale}</p>}
          {/* Contenu saisi par un utilisateur : affiché en texte brut, jamais interprété. */}
          {r.comment && <p className="notice whitespace-pre-wrap"><span className="font-bold">Commentaire : </span>{r.comment}</p>}
          {r.proposedText && <p className="notice whitespace-pre-wrap"><span className="font-bold">Texte proposé : </span>{r.proposedText}</p>}
          <div className="flex flex-wrap gap-2">
            <Link className="btn btn-sky btn-sm" href={`/admin/questions/${r.questionPublicId}`}>Ouvrir la question</Link>
            {r.canApply && (
              <form action={applyProposalAction}>
                <input type="hidden" name="report" value={r.publicId} />
                <button className="btn btn-primary btn-sm" type="submit">Remplacer l&apos;énoncé par le texte proposé</button>
              </form>
            )}
            <form action={resolveReportAction}>
              <input type="hidden" name="report" value={r.publicId} />
              <input type="hidden" name="decision" value="accepted" />
              <button className="btn btn-light btn-sm" type="submit">Traité, accepté</button>
            </form>
            <form action={resolveReportAction}>
              <input type="hidden" name="report" value={r.publicId} />
              <input type="hidden" name="decision" value="rejected" />
              <button className="btn btn-light btn-sm" type="submit">Rejeter</button>
            </form>
            {r.questionStatus !== "retired" && (
              <form action={questionStatusAction}>
                <input type="hidden" name="question" value={r.questionPublicId} />
                <input type="hidden" name="status" value="retired" />
                <input type="hidden" name="back" value="/admin" />
                <button className="btn btn-light btn-sm" type="submit">Retirer la question</button>
              </form>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
