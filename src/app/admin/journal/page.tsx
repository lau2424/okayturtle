import { listAudit } from "@/lib/dal/admin";
import { LocalTime } from "@/components/LocalTime";

export default async function JournalPage() {
  const rows = await listAudit();
  return (
    <>
      <h1 className="text-3xl">Journal</h1>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Cible</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}><td><LocalTime iso={r.createdAt.toISOString()} lang="fr" time /></td><td dir="ltr">{r.email ?? "système"}</td><td>{r.action}</td><td className="break-all">{r.target}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
