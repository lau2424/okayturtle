import { listSales } from "@/lib/dal/admin";
import { LocalTime } from "@/components/LocalTime";

const eur = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);

export default async function SalesPage() {
  const { totals, orders, packs, packTotals } = await listSales();
  const conversion = totals.users > 0 ? Math.round((totals.buyers / totals.users) * 100) : 0;
  const tiles: [string, string][] = [
    ["Comptes", String(totals.users)], ["Acheteurs", String(totals.buyers)], ["Conversion", `${conversion} %`],
    ["Paiements", String(totals.paid)], ["Chiffre d'affaires", eur(totals.revenueCents)],
    ["Lots de centres", String(packTotals.paid)], ["CA des centres", eur(packTotals.revenueCents)],
    ["CA total", eur(totals.revenueCents + packTotals.revenueCents)],
  ];
  return (
    <>
      <h1 className="text-3xl">Ventes</h1>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card card-flat"><p className="text-sm font-bold muted">{label}</p><p className="font-display text-3xl font-semibold">{value}</p></div>
        ))}
      </div>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>E-mail</th><th>Palier</th><th>Type</th><th>État</th><th>Montant</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.publicId}>
                <td><LocalTime iso={o.createdAt.toISOString()} lang="fr" time /></td><td dir="ltr">{o.email}</td><td>{o.tier}</td>
                <td>{o.kind === "extension" ? "prolongation" : "achat"}</td><td>{o.status}</td>
                <td>{o.amountCents === null ? "—" : eur(o.amountCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="text-2xl">Lots des centres</h2>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>Centre</th><th>Palier</th><th>Lot</th><th>Utilisés</th><th>État</th><th>Montant payé</th></tr></thead>
          <tbody>
            {packs.map((p) => (
              <tr key={p.publicId}>
                <td><LocalTime iso={p.createdAt.toISOString()} lang="fr" time /></td><td>{p.center}</td><td>{p.tier}</td>
                <td>{p.packSize}</td><td>{p.used}</td><td>{p.status}</td><td>{p.amountCents === null ? "—" : eur(p.amountCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
