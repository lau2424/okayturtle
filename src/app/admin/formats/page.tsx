import { listFormats } from "@/lib/dal/admin";
import { saveFormatAction } from "../actions";

export default async function FormatsPage() {
  const { domains, levels } = await listFormats();
  return (
    <>
      <h1 className="text-3xl">Formats d&apos;examen</h1>
      <p className="notice">Chaque valeur doit venir d&apos;un document. Tant que la case « démonstration » est cochée, le candidat voit un avertissement « format non officiel ».</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {levels.map((l) => (
          <form key={l.levelPublicId} action={saveFormatAction} className="card card-flat stack">
            <input type="hidden" name="level" value={l.levelPublicId} />
            <p className="flex gap-2"><span className="tag tag-sky">{l.federation}</span><span className="tag">{l.tier === "instructor" ? "palier moniteur" : "palier Divemaster"}</span></p>
            <label className="label">Nom exact du niveau<input className="field" name="levelName" defaultValue={l.levelName} required /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="label">Durée (minutes)<input className="field" type="number" name="durationMinutes" min={1} defaultValue={l.durationMinutes ?? ""} required /></label>
              <label className="label">Seuil de réussite (%)<input className="field" type="number" name="passPercent" min={1} max={100} defaultValue={l.passPercent ?? ""} required /></label>
            </div>
            <fieldset>
              <legend className="label">Questions par domaine</legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {domains.map((d) => (
                  <label key={d} className="text-sm font-bold">{d}<input className="field" type="number" name={`count_${d}`} min={0} defaultValue={l.counts[d] ?? 0} /></label>
                ))}
              </div>
            </fieldset>
            <label className="label">Source de ces valeurs<input className="field" name="source" defaultValue={l.source} placeholder="Document, page, date" /></label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="isDemo" defaultChecked={l.isDemo} className="w-5 h-5" /> Format de démonstration (non officiel)</label>
            <button className="btn btn-primary btn-sm" type="submit">Enregistrer</button>
          </form>
        ))}
      </div>
    </>
  );
}
