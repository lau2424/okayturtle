import Link from "next/link";
import { CENTER_STATUSES, listCenters } from "@/lib/dal/admin-centers";
import type { CenterStatus } from "@/lib/dal/centers";
import { decideCenterAction } from "../actions";
import { LocalTime } from "@/components/LocalTime";

const LABELS: Record<CenterStatus, string> = {
  pending: "À valider", approved: "Validés", refused: "Refusés", suspended: "Suspendus", closed: "Fermés",
};

function Decision({ center, decision, label, withNote, back }: { center: string; decision: string; label: string; withNote: boolean; back: string }) {
  return (
    <form action={decideCenterAction} className="flex flex-wrap gap-1">
      <input type="hidden" name="center" value={center} />
      <input type="hidden" name="decision" value={decision} />
      <input type="hidden" name="back" value={back} />
      {withNote && <input className="field py-1 min-h-0 w-48" name="note" required maxLength={500} placeholder="Motif, vu par le gérant" aria-label="Motif" />}
      <button className="btn btn-light btn-sm" type="submit">{label}</button>
    </form>
  );
}

const eur = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);

export default async function CentersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status: raw, q: rawQ } = await searchParams;
  const q = (rawQ ?? "").slice(0, 100);
  // Une recherche porte sur tous les états, sauf si un état est choisi.
  const status = (CENTER_STATUSES as string[]).includes(raw ?? "") ? (raw as CenterStatus) : raw === "all" || q ? null : "pending";
  const centers = await listCenters(status, q);
  const back = `/admin/centers?status=${status ?? "all"}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <>
      <h1 className="text-3xl">Centres de plongée ({centers.length})</h1>
      <nav className="flex flex-wrap gap-2">
        {CENTER_STATUSES.map((s) => (
          <Link key={s} className={`btn btn-sm ${s === status ? "btn-primary" : "btn-light"}`} href={`/admin/centers?status=${s}`}>{LABELS[s]}</Link>
        ))}
        <Link className={`btn btn-sm ${status === null ? "btn-primary" : "btn-light"}`} href="/admin/centers?status=all">Tous</Link>
        <Link className="btn btn-sm btn-light" href="/admin/centers/indicators">Indicateurs</Link>
      </nav>
      <form className="flex flex-wrap gap-2" action="/admin/centers">
        <input type="hidden" name="status" value={status ?? "all"} />
        <input className="field py-1 w-72" name="q" defaultValue={q} placeholder="Nom du centre ou e-mail du gérant" aria-label="Rechercher un centre" />
        <button className="btn btn-light btn-sm" type="submit">Rechercher</button>
      </form>
      <p className="notice text-sm">Avant de valider : vérifier que le centre existe (site web, annuaires de la fédération) et que l&apos;adresse du gérant semble lui appartenir. Le site web s&apos;affiche en texte : copie-le plutôt que de cliquer.</p>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Centre</th><th>Pays</th><th>Gérant</th><th>TVA</th><th>Site web</th><th>Demandé le</th><th>Stock DM / Moniteur</th><th>Achetées / activées</th><th>CA</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            {centers.map((c) => (
              <tr key={c.publicId}>
                <td><Link className="link" href={`/admin/centers/${c.publicId}`}>{c.name}</Link></td>
                <td>{c.country}</td>
                <td dir="ltr">{c.managerEmail} {c.managerBlocked && <span className="tag tag-peach">bloqué</span>}</td>
                <td dir="ltr">{c.vatNumber ?? "—"}</td>
                <td dir="ltr" className="text-sm break-all">{c.website ?? "—"}</td>
                <td><LocalTime iso={c.createdAt.toISOString()} lang="fr" /></td>
                <td>{c.stock.divemaster} / {c.stock.instructor}</td>
                <td>{c.bought} / {c.used}</td>
                <td>{eur(c.revenueCents)}</td>
                <td>{LABELS[c.status as CenterStatus] ?? c.status}{c.reviewNote && <span className="block text-sm muted">{c.reviewNote}</span>}</td>
                <td>
                  <div className="flex flex-col gap-1">
                    {(c.status === "pending" || c.status === "refused") && <Decision center={c.publicId} decision="approve" label="Valider" withNote={false} back={back} />}
                    {c.status === "pending" && <Decision center={c.publicId} decision="refuse" label="Refuser" withNote back={back} />}
                    {c.status === "approved" && <Decision center={c.publicId} decision="suspend" label="Suspendre" withNote back={back} />}
                    {c.status === "suspended" && !c.managerBlocked && <Decision center={c.publicId} decision="reactivate" label="Réactiver" withNote={false} back={back} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
