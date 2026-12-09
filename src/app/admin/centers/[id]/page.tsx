import Link from "next/link";
import { notFound } from "next/navigation";
import { getCenterDetail, MAX_GIFT_UNITS } from "@/lib/dal/admin-centers";
import type { CenterStatus } from "@/lib/dal/centers";
import { decideCenterAction, giftUnitsAction, releaseRefundAction, restoreLotAction } from "../../actions";
import { LocalTime } from "@/components/LocalTime";

const STATUS: Record<CenterStatus, string> = { pending: "À valider", approved: "Validé", refused: "Refusé", suspended: "Suspendu", closed: "Fermé" };
const MOVE: Record<string, string> = {
  credit: "Crédit (paiement)", activation: "Activation", extension: "Prolongation", refund_requested: "Remboursement demandé",
  refund_confirmed: "Remboursement confirmé", refund_cancelled: "Remboursement annulé", expiry: "Expiration", gift: "Unités offertes", dispute: "Contestation",
  dispute_won: "Contestation gagnée", closure: "Fermeture du centre",
};
const INVITE: Record<string, string> = { pending: "En attente", expired: "Expirée", activated: "Activée", cancelled: "Annulée", failed: "Échec d'envoi" };
const TIER: Record<string, string> = { divemaster: "Divemaster", instructor: "Moniteur" };
const eur = (cents: number | null) => (cents === null ? "—" : new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100));
const date = (d: Date | null) => (d ? <LocalTime iso={d.toISOString()} lang="fr" /> : "—");

function Decision({ center, decision, label, withNote }: { center: string; decision: string; label: string; withNote: boolean }) {
  return (
    <form action={decideCenterAction} className="flex flex-wrap gap-1">
      <input type="hidden" name="center" value={center} />
      <input type="hidden" name="decision" value={decision} />
      <input type="hidden" name="back" value={`/admin/centers/${center}`} />
      {withNote && <input className="field py-1 min-h-0 w-56" name="note" required maxLength={500} placeholder="Motif, vu par le gérant" aria-label="Motif" />}
      <button className="btn btn-light btn-sm" type="submit">{label}</button>
    </form>
  );
}

// Détail d'un centre (section « Administration » de docs/21) : lots, invitations, élèves, journal des mouvements d'unités.
// Actions : suspendre, réactiver, créditer des unités offertes avec motif. L'admin ne voit pas la progression des élèves.
export default async function CenterDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  const d = await getCenterDetail(id);
  if (!d) notFound();
  const c = d.center;
  const status = c.status as CenterStatus;

  return (
    <>
      <p><Link className="link" href="/admin/centers?status=all">Tous les centres</Link></p>
      <h1 className="text-3xl">{c.name}</h1>
      {m === "gift-ok" && <p className="notice" role="status">Unités offertes ajoutées au stock.</p>}
      {m === "gift-failed" && <p className="notice notice-warn" role="alert">Unités non ajoutées : centre ni validé ni suspendu, ou saisie incomplète.</p>}
      {m === "restore-ok" && <p className="notice" role="status">Lot rétabli : ses unités restantes sont revenues au stock. Le centre reste suspendu tant que tu ne le réactives pas.</p>}
      {m === "release-ok" && <p className="notice" role="status">Unités en cours de remboursement rendues au stock.</p>}
      {m === "release-failed" && <p className="notice notice-warn" role="alert">Ce lot n&apos;a plus d&apos;unité en cours de remboursement.</p>}
      {m === "restore-failed" && <p className="notice notice-warn" role="alert">Ce lot n&apos;est plus contesté.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card card-flat stack text-sm">
          <p><span className="font-bold">État :</span> {STATUS[status] ?? c.status}{c.reviewNote && <> · {c.reviewNote}</>}</p>
          <p><span className="font-bold">Gérant :</span> <span dir="ltr">{c.managerEmail}</span> {c.managerBlocked && <span className="tag tag-peach">bloqué</span>}</p>
          <p><span className="font-bold">Pays :</span> {c.country} · <span className="font-bold">TVA :</span> <span dir="ltr">{c.vatNumber ?? "—"}</span></p>
          <p className="break-all"><span className="font-bold">Site web :</span> <span dir="ltr">{c.website ?? "—"}</span></p>
          <p><span className="font-bold">Langue des e-mails :</span> {c.emailLocale} · <span className="font-bold">Demandé le</span> {date(c.createdAt)}</p>
          <div className="flex flex-wrap gap-2">
            {(status === "pending" || status === "refused") && <Decision center={c.publicId} decision="approve" label="Valider" withNote={false} />}
            {status === "pending" && <Decision center={c.publicId} decision="refuse" label="Refuser" withNote />}
            {status === "approved" && <Decision center={c.publicId} decision="suspend" label="Suspendre" withNote />}
            {status === "suspended" && !c.managerBlocked && <Decision center={c.publicId} decision="reactivate" label="Réactiver" withNote={false} />}
          </div>
        </div>
        <div className="card card-flat stack text-sm">
          <h2 className="text-xl">Stock</h2>
          <table className="table">
            <thead><tr><th>Palier</th><th>En stock</th><th>En attente</th><th>Disponibles</th></tr></thead>
            <tbody>
              {(["divemaster", "instructor"] as const).map((t) => (
                <tr key={t}><td>{TIER[t]}</td><td>{d.stock[t].stock}</td><td>{d.stock[t].pending}</td><td>{d.stock[t].available}</td></tr>
              ))}
            </tbody>
          </table>
          {(status === "approved" || status === "suspended") && (
            <form action={giftUnitsAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="center" value={c.publicId} />
              <label className="flex flex-col gap-1"><span className="label">Palier</span>
                <select className="field py-1" name="tier" defaultValue="divemaster"><option value="divemaster">Divemaster</option><option value="instructor">Moniteur</option></select>
              </label>
              <label className="flex flex-col gap-1"><span className="label">Unités</span>
                <input className="field py-1 w-24" name="quantity" type="number" min={1} max={MAX_GIFT_UNITS} required defaultValue={1} />
              </label>
              <label className="flex flex-col gap-1 flex-1 min-w-48"><span className="label">Motif</span>
                <input className="field py-1" name="reason" required minLength={3} maxLength={300} placeholder="Geste commercial, essai…" />
              </label>
              <button className="btn btn-primary btn-sm" type="submit">Offrir des unités</button>
            </form>
          )}
        </div>
      </div>

      <h2 className="text-2xl">Lots ({d.lots.length})</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>Payé le</th><th>Palier</th><th>Lot</th><th>Utilisés</th><th>En remb.</th><th>Remboursés</th><th>Restants</th><th>Expire le</th><th>Payé</th><th>Remboursé</th><th>État</th></tr></thead>
          <tbody>
            {d.lots.map((l) => (
              <tr key={l.publicId}>
                <td>{date(l.paidAt)}</td><td>{TIER[l.tier]}</td><td>{l.packSize}{l.gift && <span className="tag tag-sky ms-1">offert</span>}</td>
                <td>{l.used}</td><td>{l.refunding}</td><td>{l.refunded}</td><td>{l.left}</td><td>{date(l.expiresAt)}</td>
                <td>{eur(l.amountCents)}</td><td>{l.amountRefundedCents > 0 ? eur(l.amountRefundedCents) : "—"}</td>
                <td>
                  {l.status}
                  {l.status === "disputed" && (
                    <form action={restoreLotAction}>
                      <input type="hidden" name="center" value={c.publicId} />
                      <input type="hidden" name="lot" value={l.publicId} />
                      <button className="btn btn-light btn-sm" type="submit">Rétablir (contestation gagnée)</button>
                    </form>
                  )}
                  {l.refunding > 0 && (
                    <form action={releaseRefundAction}>
                      <input type="hidden" name="center" value={c.publicId} />
                      <input type="hidden" name="lot" value={l.publicId} />
                      <button className="btn btn-light btn-sm" type="submit" title="Seulement après avoir vérifié dans Stripe qu'aucun remboursement n'a été fait">Rendre les {l.refunding} en cours au stock</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl">Élèves ({d.students.length})</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>E-mail</th><th>Depuis</th><th>Accès offert jusqu&apos;au</th><th>Unités</th><th>Partage</th></tr></thead>
          <tbody>
            {d.students.map((s) => (
              <tr key={s.userPublicId}>
                <td dir="ltr">{s.email}</td><td>{date(s.since)}</td><td>{date(s.offeredEndsAt)}</td><td>{s.unitsUsed}</td><td>{s.sharing ? "oui" : "non"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl">Invitations ({d.invitations.length})</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>E-mail</th><th>Palier</th><th>État</th><th>Envoyée le</th><th>Expire le</th><th>Activée le</th></tr></thead>
          <tbody>
            {d.invitations.map((i) => (
              <tr key={i.publicId}>
                <td dir="ltr">{i.email}</td><td>{TIER[i.tier]}</td><td>{INVITE[i.state] ?? i.state}</td><td>{date(i.sentAt)}</td><td>{date(i.expiresAt)}</td><td>{date(i.activatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl">Journal des mouvements d&apos;unités</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>Date</th><th>Mouvement</th><th>Quantité</th><th>Lot</th><th>Élève</th><th>Par</th></tr></thead>
          <tbody>
            {d.movements.map((mv) => (
              <tr key={mv.id}>
                <td><LocalTime iso={mv.createdAt.toISOString()} lang="fr" time /></td><td>{MOVE[mv.kind] ?? mv.kind}</td>
                <td>{mv.quantity > 0 ? `+${mv.quantity}` : mv.quantity}</td><td dir="ltr" className="break-all">{mv.lot ?? "—"}</td>
                <td dir="ltr">{mv.who ?? "—"}</td><td dir="ltr">{mv.actor ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl">Historique du centre</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>Date</th><th>Action</th><th>Détail</th></tr></thead>
          <tbody>
            {d.history.map((h, k) => (
              <tr key={k}><td><LocalTime iso={h.createdAt.toISOString()} lang="fr" time /></td><td>{h.action}</td><td className="break-all">{h.target}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
