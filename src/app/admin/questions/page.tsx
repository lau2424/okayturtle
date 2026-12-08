import Link from "next/link";
import { listQuestions } from "@/lib/dal/admin";
import { questionStatusAction } from "../actions";

const STATUSES = ["draft", "reviewed", "validated", "retired"];
const LABEL: Record<string, string> = { draft: "Brouillon", reviewed: "Relue", validated: "Validée", retired: "Retirée" };

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ status?: string; domain?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const domain = /^[a-z]{1,20}$/.test(sp.domain ?? "") ? sp.domain : undefined;
  const questions = await listQuestions({ status, domain });
  const here = `/admin/questions${status ? `?status=${status}` : ""}`;

  return (
    <>
      <h1 className="text-3xl">Questions ({questions.length})</h1>
      <p className="flex flex-wrap gap-2">
        <Link className={`tag ${!status ? "tag-orange" : ""}`} href="/admin/questions">Toutes</Link>
        {STATUSES.map((s) => (<Link key={s} className={`tag ${status === s ? "tag-orange" : ""}`} href={`/admin/questions?status=${s}`}>{LABEL[s]}</Link>))}
      </p>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Énoncé (anglais)</th><th>Domaine</th><th>Statut</th><th>Marques</th><th>Changer le statut</th></tr></thead>
          <tbody>
            {questions.map((q) => (
              <tr key={q.publicId}>
                <td className="min-w-64"><Link className="link" href={`/admin/questions/${q.publicId}`}>{q.stem || "(sans texte)"}</Link></td>
                <td>{q.domain}</td>
                <td>{LABEL[q.status] ?? q.status} · v{q.version}</td>
                <td className="space-x-1">
                  {q.safety && <span className="tag tag-peach">sécurité</span>}
                  {q.isCalc && <span className="tag tag-sky">calcul</span>}
                  {q.isMock && <span className="tag">démo</span>}
                  {q.openReports > 0 && <span className="tag tag-orange">{q.openReports} signalement(s)</span>}
                </td>
                <td>
                  <form action={questionStatusAction} className="flex gap-1">
                    <input type="hidden" name="question" value={q.publicId} />
                    <input type="hidden" name="back" value={here} />
                    <select name="status" defaultValue={q.status} className="field py-1 min-h-0 w-auto" aria-label="Statut">
                      {STATUSES.map((s) => (<option key={s} value={s}>{LABEL[s]}</option>))}
                    </select>
                    <button className="btn btn-light btn-sm" type="submit">OK</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
