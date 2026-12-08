import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuestionForEdit } from "@/lib/dal/admin";
import { correctChoiceAction, saveMetaAction, saveTextAction } from "../../actions";

export default async function QuestionEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{16,32}$/.test(id)) notFound();
  const q = await getQuestionForEdit(id);
  if (!q) notFound();
  const here = `/admin/questions/${q.publicId}`;

  return (
    <>
      <p><Link className="link" href="/admin/questions">← Questions</Link></p>
      <h1 className="text-3xl">Question · {q.domain}</h1>
      <p className="flex flex-wrap gap-2">
        <span className="tag tag-orange">{q.status}</span><span className="tag">v{q.version}</span>
        {q.safety && <span className="tag tag-peach">sécurité</span>}{q.isCalc && <span className="tag tag-sky">calcul</span>}{q.isMock && <span className="tag">démo</span>}
        <span className="tag">source : {q.sourceRef || "non renseignée"}</span>
      </p>
      <p className="notice">Modifier le texte anglais remet les traductions de cette variante en brouillon : elles ne sont plus servies tant qu&apos;elles ne sont pas republiées.</p>
      <form action={saveMetaAction} className="card card-flat stack">
        <input type="hidden" name="question" value={q.publicId} />
        <input type="hidden" name="back" value={here} />
        <h2 className="text-2xl">Réglages</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="label">Domaine
            <select className="field" name="domain" defaultValue={q.domain}>{q.domains.map((d) => (<option key={d} value={d}>{d}</option>))}</select>
          </label>
          <label className="label">Difficulté (1 à 3)<input className="field" type="number" name="difficulty" min={1} max={3} defaultValue={q.difficulty} /></label>
          <label className="label">Source<input className="field" name="sourceRef" defaultValue={q.sourceRef} maxLength={300} /></label>
        </div>
        <p className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2"><input type="checkbox" name="safety" defaultChecked={q.safety} /> Question de sécurité</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isCalc" defaultChecked={q.isCalc} /> Question de calcul</label>
        </p>
        <fieldset className="stack">
          <legend className="label">Niveaux où la question est servie</legend>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            {q.levels.map((l) => (
              <label key={l.publicId} className="flex items-center gap-2">
                <input type="checkbox" name="level" value={l.publicId} defaultChecked={l.checked} /> {l.federation} · {l.name}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn btn-primary btn-sm" type="submit">Enregistrer les réglages</button>
      </form>
      {q.variants.map((v) => (
        <section key={v.units} className="stack">
          <h2 className="text-2xl">Variante : {v.units === "any" ? "toutes unités" : v.units === "metric" ? "métrique" : "impérial"}</h2>
          {v.locales[0] && (
            <form action={correctChoiceAction} className="card card-flat stack">
              <input type="hidden" name="question" value={q.publicId} />
              <input type="hidden" name="back" value={here} />
              <fieldset className="stack">
                <legend className="label">Bonne réponse de cette variante</legend>
                {v.locales[0].choices.map((c) => (
                  <label key={c.publicId} className="flex items-start gap-2">
                    <input type="radio" name="choice" value={c.publicId} defaultChecked={c.correct} className="mt-1" /> {c.text}
                  </label>
                ))}
              </fieldset>
              <p className="text-sm muted">Changer la bonne réponse repasse la question en brouillon : elle n&apos;est plus servie tant que tu ne l&apos;as pas revalidée.</p>
              <button className="btn btn-light btn-sm" type="submit">Changer la bonne réponse</button>
            </form>
          )}
          <div className="grid gap-5 lg:grid-cols-2">
            {v.locales.map((t) => (
              <form key={t.locale} action={saveTextAction} className="card card-flat stack">
                <input type="hidden" name="question" value={q.publicId} />
                <input type="hidden" name="units" value={v.units} />
                <input type="hidden" name="locale" value={t.locale} />
                <input type="hidden" name="back" value={here} />
                <p className="flex gap-2"><span className="tag tag-sky">{t.locale}</span><span className="tag">{t.status}</span></p>
                <label className="label">Énoncé<textarea className="field" name="stem" rows={3} defaultValue={t.stem} required /></label>
                {t.choices.map((c, i) => (
                  <label key={c.publicId} className="label">
                    Proposition {i + 1} {c.correct && <span className="tag tag-orange">bonne réponse</span>}
                    <input type="hidden" name="choiceId" value={c.publicId} />
                    <input className="field" name="choiceText" defaultValue={c.text} required />
                  </label>
                ))}
                <label className="label">Explication<textarea className="field" name="explanation" rows={5} defaultValue={t.explanation} required /></label>
                <button className="btn btn-primary btn-sm" type="submit">Enregistrer et publier ({t.locale})</button>
              </form>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
