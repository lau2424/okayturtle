import { listUsers } from "@/lib/dal/admin";
import { blockUserAction, grantAccessAction } from "../actions";
import { LocalTime } from "@/components/LocalTime";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const search = (q ?? "").slice(0, 100);
  const users = await listUsers(search);
  return (
    <>
      <h1 className="text-3xl">Utilisateurs ({users.length})</h1>
      <form className="flex gap-2 max-w-md" action="/admin/users">
        <input className="field" name="q" defaultValue={search} placeholder="Rechercher une adresse" aria-label="Rechercher" />
        <button className="btn btn-light" type="submit">Chercher</button>
      </form>
      <div className="card card-flat overflow-x-auto">
        <table className="table">
          <thead><tr><th>E-mail</th><th>Inscrit le</th><th>Langue</th><th>Réponses</th><th>Accès</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.publicId}>
                <td dir="ltr">{u.email} {u.role === "admin" && <span className="tag tag-orange">admin</span>} {u.blocked && <span className="tag tag-peach">bloqué</span>}</td>
                <td><LocalTime iso={u.createdAt.toISOString()} lang="fr" /></td>
                <td>{u.locale}</td>
                <td>{u.answered}</td>
                <td>{u.endsAt ? `${u.tier} jusqu'au ${u.endsAt.toLocaleDateString("fr-FR")}` : "gratuit"}</td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    <form action={grantAccessAction} className="flex gap-1">
                      <input type="hidden" name="user" value={u.publicId} />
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
                        <button className="btn btn-light btn-sm" type="submit">{u.blocked ? "Débloquer" : "Bloquer"}</button>
                      </form>
                    )}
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
