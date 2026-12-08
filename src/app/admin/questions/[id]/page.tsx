import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuestionForEdit } from "@/lib/dal/admin";
import { saveTextAction } from "../../actions";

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
      {q.variants.map((v) => (
        <section key={v.units} className="stack">
          <h2 className="text-2xl">Variante : {v.units === "any" ? "toutes unités" : v.units === "metric" ? "métrique" : "impérial"}</h2>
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
