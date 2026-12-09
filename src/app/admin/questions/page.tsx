import Link from "next/link";
import { listQuestions } from "@/lib/dal/admin";
import { questionStatusAction } from "../actions";

const STATUSES = ["draft", "reviewed", "validated", "retired"];
const LABEL: Record<string, string> = { draft: "Brouillon", reviewed: "Relue", validated: "Validée", retired: "Retirée" };
const DOMAINS: [string, string][] = [
  ["physics", "Physique"],
  ["physiology", "Physiologie"],
  ["decompression", "Décompression"],
  ["equipment", "Matériel"],
  ["environment", "Environnement"],
  ["skills", "Techniques"],
  ["standards", "Standards"],
];

type Filters = { status?: string; domain?: string; q?: string; page?: number };

/** Adresse de la liste avec les filtres donnés. Les valeurs vides sont omises. */
function url(f: Filters): string {
  const p = new URLSearchParams();
  if (f.status) p.set("status", f.status);
  if (f.domain) p.set("domain", f.domain);
  if (f.q) p.set("q", f.q);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  const qs = p.toString();
  return `/admin/questions${qs ? `?${qs}` : ""}`;
}

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ status?: string; domain?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const domain = DOMAINS.some(([d]) => d === sp.domain) ? sp.domain : undefined;
  const q = (sp.q ?? "").trim().slice(0, 100) || undefined;
  const requested = Number.parseInt(sp.page ?? "1", 10);
  const { total, page, pages, questions } = await listQuestions({ status, domain, search: q, page: Number.isFinite(requested) ? requested : 1 });
  const filters = { status, domain, q };
  const here = url({ ...filters, page });

  return (
    <>
      <h1 className="text-3xl">Questions ({total.toLocaleString("fr-FR")})</h1>
      <p className="flex flex-wrap gap-2">
        <Link className={`tag ${!status ? "tag-orange" : ""}`} href={url({ ...filters, status: undefined })}>Tous statuts</Link>
        {STATUSES.map((s) => (<Link key={s} className={`tag ${status === s ? "tag-orange" : ""}`} href={url({ ...filters, status: s })}>{LABEL[s]}</Link>))}
      </p>
      <p className="flex flex-wrap gap-2">
        <Link className={`tag ${!domain ? "tag-orange" : ""}`} href={url({ ...filters, domain: undefined })}>Tous thèmes</Link>
        {DOMAINS.map(([d, label]) => (<Link key={d} className={`tag ${domain === d ? "tag-orange" : ""}`} href={url({ ...filters, domain: d })}>{label}</Link>))}
      </p>
      <form className="flex flex-wrap items-center gap-2" action="/admin/questions">
        {status && <input type="hidden" name="status" value={status} />}
        {domain && <input type="hidden" name="domain" value={domain} />}
        <input className="field w-auto flex-1" type="search" name="q" defaultValue={q} placeholder="Rechercher dans l'énoncé, la clé ou la famille" aria-label="Rechercher" />
        <button className="btn btn-light btn-sm" type="submit">Rechercher</button>
        {q && <Link className="link" href={url({ ...filters, q: undefined })}>Effacer</Link>}
      </form>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Énoncé (anglais)</th><th>Domaine</th><th>Statut</th><th>Marques</th><th>Changer le statut</th></tr></thead>
          <tbody>
            {questions.map((x) => (
              <tr key={x.publicId}>
                <td className="min-w-64">
                  <Link className="link" href={`/admin/questions/${x.publicId}`}>{x.stem || "(sans texte)"}</Link>
                  {x.key && (
                    <span className="block text-xs muted">
                      {x.key}
                      {x.family && x.family !== x.key && <> · famille <Link className="link" href={url({ q: x.family })}>{x.family}</Link></>}
                    </span>
                  )}
                </td>
                <td>{x.domain}</td>
                <td>{LABEL[x.status] ?? x.status} · v{x.version}</td>
                <td className="space-x-1">
                  {x.safety && <span className="tag tag-peach">sécurité</span>}
                  {x.isCalc && <span className="tag tag-sky">calcul</span>}
                  {x.isMock && <span className="tag">démo</span>}
                  {x.openReports > 0 && <span className="tag tag-orange">{x.openReports} signalement(s)</span>}
                </td>
                <td>
                  <form action={questionStatusAction} className="flex gap-1">
                    <input type="hidden" name="question" value={x.publicId} />
                    <input type="hidden" name="back" value={here} />
                    <select name="status" defaultValue={x.status} className="field py-1 min-h-0 w-auto" aria-label="Statut">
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
      <nav className="flex flex-wrap items-center gap-3" aria-label="Pages">
        {page > 1 && <Link className="btn btn-light btn-sm" href={url({ ...filters, page: page - 1 })}>← Précédente</Link>}
        <span>Page {page} sur {pages}</span>
        {page < pages && <Link className="btn btn-light btn-sm" href={url({ ...filters, page: page + 1 })}>Suivante →</Link>}
      </nav>
    </>
  );
}
