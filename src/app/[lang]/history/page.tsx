import Link from "next/link";
import { pageContext, type LangParams } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { listHistory } from "@/lib/dal/attempts";
import { Turtle } from "@/components/Turtle";
import { LocalTime } from "@/components/LocalTime";

export default async function HistoryPage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const items = await listHistory(user, 100);
  const finished = items.filter((i) => i.finished).slice(0, 12).reverse();

  return (
    <section className="shell stack-lg pt-2">
      <h1>{t.history.title}</h1>
      {items.length === 0 ? (
        <div className="card flex items-center gap-4">
          <Turtle mood="think" className="w-28 flex-none" />
          <p>{t.history.empty}</p>
        </div>
      ) : (
        <>
          {finished.length > 1 && (
            <div className="card card-sky stack">
              <h2 className="text-2xl">{t.history.evolution}</h2>
              {/* Graphique en SVG : hauteurs en attributs, sans style en ligne. */}
              <svg viewBox={`0 0 ${finished.length * 40} 120`} className="w-full h-40" role="img" aria-label={t.history.evolution}>
                <line x1="0" y1="100" x2={finished.length * 40} y2="100" stroke="#213E6D" strokeWidth="2" />
                {finished.map((f, i) => (
                  <g key={f.attemptId}>
                    <rect x={i * 40 + 8} y={100 - f.percent} width="24" height={Math.max(f.percent, 2)} rx="6" fill={f.kind === "exam" ? "#D25C46" : "#213E6D"} />
                    <text x={i * 40 + 20} y="116" textAnchor="middle" fontSize="10" fill="#213E6D">{f.percent}</text>
                  </g>
                ))}
              </svg>
              <p className="text-sm flex flex-wrap gap-3">
                <span className="tag">■ {t.history.practice}</span>
                <span className="tag tag-peach">■ {t.history.exam}</span>
              </p>
            </div>
          )}
          <div className="card card-flat overflow-x-auto">
            <table className="table">
              <thead>
                <tr><th>{t.history.date}</th><th>{t.history.kind}</th><th>{t.history.score}</th><th></th></tr>
              </thead>
              <tbody>
                {items.map((h) => (
                  <tr key={h.attemptId}>
                    <td><LocalTime iso={h.startedAt} lang={lang} time /></td>
                    <td>{t.history[h.kind]}</td>
                    <td>{h.finished ? `${h.correct}/${h.total} · ${h.percent}%` : t.history.inProgress}</td>
                    <td className="text-end">
                      <Link className="link" href={h.finished ? `/${lang}/attempt/${h.attemptId}/result` : `/${lang}/attempt/${h.attemptId}`}>
                        {h.finished ? t.history.open : t.history.resume}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
