import { listUsers } from "@/lib/dal/admin";
import { blockUserAction, grantAccessAction } from "../actions";
import { LocalTime } from "@/components/LocalTime";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const search = (q ?? "").slice(0, 100);
  const users = await listUsers(search);
  // Après une action, on revient sur la même recherche.
  const back = search ? `/admin/users?q=${encodeURIComponent(search)}` : "/admin/users";
  return (
    <>
      <h1 className="text-3xl">Utilisateurs ({users.length})</h1>
      <form className="flex gap-2 max-w-md" action="/admin/users">
        <input className="field" name="q" defaultValue={search} placeholder="Rechercher une adresse" aria-label="Rechercher" />
        <button className="btn btn-light" type="submit">Chercher</button>
      </form>
      <p className="flex flex-wrap gap-2">
        <a className="btn btn-sky btn-sm" href="/admin/users/export" download>Exporter la base (CSV)</a>
        <a className="btn btn-sky btn-sm" href="/admin/users/export?optin=1" download>Exporter ceux qui acceptent les e-mails</a>
      </p>
      <p className="notice text-sm">Seules les personnes de la colonne « E-mails » marquées « oui » ont accepté de recevoir des messages commerciaux. N&apos;écris jamais aux autres.</p>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>E-mail</th><th>Profil</th><th>E-mails</th><th>Inscrit le</th><th>Langue</th><th>Réponses</th><th>Accès</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.publicId}>
                <td dir="ltr">{u.email} {u.role === "admin" && <span className="tag tag-orange">admin</span>} {u.blocked && !u.deleted && <span className="tag tag-peach">bloqué</span>}</td>
                <td className="text-sm">{[u.firstName, u.ageRange, u.country, u.examMonth && `examen ${u.examMonth}`, u.diveCount && `${u.diveCount} plongées`, u.trainingCenter, u.referral, u.goal].filter(Boolean).join(" · ") || "—"}</td>
                <td>{u.marketing ? "oui" : "non"}</td>
                <td><LocalTime iso={u.createdAt.toISOString()} lang="fr" /></td>
                <td>{u.locale}</td>
                <td>{u.answered}</td>
                <td>{u.endsAt ? `${u.tier} jusqu'au ${u.endsAt.toLocaleDateString("fr-FR")}` : "gratuit"}</td>
                <td>
                  {u.deleted ? <span className="muted text-sm">compte supprimé</span> : (
                  <div className="flex flex-wrap gap-1">
                    <form action={grantAccessAction} className="flex gap-1">
                      <input type="hidden" name="user" value={u.publicId} />
                      <input type="hidden" name="back" value={back} />
                      <select name="tier" className="field py-1 min-h-0 w-auto" aria-label="Palier">
                        <option value="divemaster">Divemaster</option>
                        <option value="instructor">Moniteur</option>
                      </select>
                      <button className="btn btn-light btn-sm" type="submit">+30 jours</button>
                    </form>
                    {u.role !== "admin" && (
                      <form action={blockUserAction}>
                        <input type="hidden" name="user" value={u.publicId} />
                        <input type="hidden" name="blocked" value={u.blocked ? "0" : "1"} />
                        <input type="hidden" name="back" value={back} />
                        <button className="btn btn-light btn-sm" type="submit">{u.blocked ? "Débloquer" : "Bloquer"}</button>
                      </form>
                    )}
                  </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
