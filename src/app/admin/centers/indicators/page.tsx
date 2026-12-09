import Link from "next/link";
import { getCenterIndicators } from "@/lib/dal/admin-centers";

const eur = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
const rate = (r: number | null) => (r === null ? "—" : `${r} %`);
const TIER: Record<string, string> = { divemaster: "Divemaster", instructor: "Moniteur" };

// Indicateurs de l'offre centres (section « Indicateurs » de docs/21).
export default async function CenterIndicatorsPage() {
  const k = await getCenterIndicators();
  const tiles: [string, string, string][] = [
    ["Centres inscrits", String(k.centers.total), `${k.centers.approved} validés`],
    ["Centres acheteurs", String(k.centers.buyers), "au moins un lot payé"],
    ["Taux d'activation", rate(k.activation.rate), `${k.activation.activated} activées sur ${k.activation.sent} envoyées`],
    ["Délai d'activation", k.medianActivationHours === null ? "—" : `${k.medianActivationHours} h`, "médiane, de l'envoi à l'activation"],
    ["Rachat", rate(k.rebuy.rate), `${k.rebuy.repeat} centres sur ${k.rebuy.buyers} ont acheté un 2e lot`],
    ["Partage", rate(k.sharing.rate), `${k.sharing.sharing} élèves sur ${k.sharing.students} partagent`],
    ["Conversion après accès offert", rate(k.conversion.rate), `${k.conversion.buyers} élèves sur ${k.conversion.students} ont acheté eux-mêmes`],
  ];
  return (
    <>
      <p><Link className="link" href="/admin/centers?status=all">Tous les centres</Link></p>
      <h1 className="text-3xl">Indicateurs des centres</h1>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
        {tiles.map(([label, value, hint]) => (
          <div key={label} className="card card-flat">
            <p className="text-sm font-bold muted">{label}</p>
            <p className="font-display text-3xl font-semibold">{value}</p>
            <p className="text-sm muted">{hint}</p>
          </div>
        ))}
      </div>

      <h2 className="text-2xl">Lots vendus</h2>
      <p className="muted text-sm">Hors unités offertes. Chiffre d&apos;affaires taxes comprises, remboursements déduits.</p>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Palier</th><th>Taille</th><th>Lots</th><th>Chiffre d&apos;affaires</th></tr></thead>
          <tbody>
            {k.packs.map((p) => (
              <tr key={`${p.tier}-${p.packSize}`}><td>{TIER[p.tier]}</td><td>{p.packSize}</td><td>{p.count}</td><td>{eur(p.revenueCents)}</td></tr>
            ))}
            <tr className="font-bold">
              <td>Total</td><td /><td>{k.packs.reduce((s, p) => s + p.count, 0)}</td><td>{eur(k.packs.reduce((s, p) => s + p.revenueCents, 0))}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="stack">
          <h2 className="text-2xl">Centres par pays</h2>
          <div className="card card-flat overflow-x-auto">
            <table className="table">
              <thead><tr><th>Pays</th><th>Inscrits</th><th>Validés</th><th>Acheteurs</th></tr></thead>
              <tbody>
                {k.byCountry.map((r) => (<tr key={r.country}><td>{r.country}</td><td>{r.total}</td><td>{r.approved}</td><td>{r.buyers}</td></tr>))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="stack">
          <h2 className="text-2xl">Unités perdues à l&apos;expiration</h2>
          <div className="card card-flat overflow-x-auto">
            {k.lostUnits.length === 0 ? (
              <p className="muted">Aucune unité perdue.</p>
            ) : (
              <table className="table">
                <thead><tr><th>Mois d&apos;expiration</th><th>Unités</th></tr></thead>
                <tbody>{k.lostUnits.map((r) => (<tr key={r.month}><td>{r.month}</td><td>{r.units}</td></tr>))}</tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
