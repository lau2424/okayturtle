// Ajoute un historique de démonstration (séances terminées, examens blancs, résultats) à un compte de la base de développement.
// Rien n'est effacé : les séances existantes du compte sont conservées.
//   npm run db:seed:history -- adresse@exemple.com
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, inArray, sql } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";

const pid = () => randomBytes(16).toString("base64url");
const shuffle = <T>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Du plus ancien au plus récent : le taux de réussite monte, comme chez un candidat qui progresse.
const PLAN: { kind: "practice" | "mistakes" | "exam"; daysAgo: number; size: number; accuracy: number }[] = [
  { kind: "practice", daysAgo: 14, size: 20, accuracy: 0.5 },
  { kind: "practice", daysAgo: 12, size: 20, accuracy: 0.55 },
  { kind: "exam", daysAgo: 11, size: 0, accuracy: 0.6 },
  { kind: "practice", daysAgo: 9, size: 30, accuracy: 0.65 },
  { kind: "mistakes", daysAgo: 8, size: 20, accuracy: 0.7 },
  { kind: "practice", daysAgo: 6, size: 20, accuracy: 0.75 },
  { kind: "exam", daysAgo: 5, size: 0, accuracy: 0.72 },
  { kind: "practice", daysAgo: 3, size: 30, accuracy: 0.8 },
  { kind: "practice", daysAgo: 2, size: 20, accuracy: 0.85 },
  { kind: "exam", daysAgo: 1, size: 0, accuracy: 0.88 },
];

async function main() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  if (!email) throw new Error("Usage : npm run db:seed:history -- adresse@exemple.com");
  if (process.env.NODE_ENV === "production") throw new Error("Données de démonstration interdites en production");
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) throw new Error(`Refusé : la base visée (${host}) n'est pas locale.`);

  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle({ client, schema });
  try {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (!user) throw new Error("Compte introuvable dans la base de développement.");
    if (!user.levelId) throw new Error("Ce compte n'a pas encore choisi de niveau.");

    // Questions servables à ce compte : validées, rattachées à son niveau, dans ses unités.
    const pool = await db.execute<{ question_id: number; variant_id: number; domain_id: number }>(sql`
      select q.id as question_id, v.id as variant_id, q.domain_id
      from questions q
      join question_scopes s on s.question_id = q.id and s.level_id = ${user.levelId}
      join question_variants v on v.question_id = q.id and v.units in ('any', ${user.units})
      where q.status = 'validated'
    `);
    if (pool.length === 0) throw new Error("Aucune question validée pour le niveau de ce compte.");
    const choices = await db
      .select({ id: schema.choices.id, variantId: schema.choices.variantId, correct: schema.choices.correct })
      .from(schema.choices)
      .where(inArray(schema.choices.variantId, pool.map((p) => Number(p.variant_id))));

    const [format] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, user.levelId)).limit(1);
    const parts = format ? await db.select().from(schema.examFormatDomains).where(eq(schema.examFormatDomains.formatId, format.id)) : [];

    let created = 0;
    for (const step of PLAN) {
      let picked = shuffle([...pool]);
      if (step.kind === "exam") {
        if (!format) continue;
        picked = parts.flatMap((p) => shuffle(pool.filter((q) => Number(q.domain_id) === p.domainId)).slice(0, p.questionCount));
      } else {
        picked = picked.slice(0, step.size);
      }
      if (picked.length === 0) continue;

      const startedAt = new Date(Date.now() - step.daysAgo * 86_400_000 - Math.floor(Math.random() * 6) * 3_600_000);
      const minutes = step.kind === "exam" ? Math.max(5, (format?.durationMinutes ?? 20) - 4) : Math.ceil(picked.length * 0.8);
      const finishedAt = new Date(startedAt.getTime() + minutes * 60_000);

      // Nombre exact de bonnes réponses, réparti au hasard : le résultat suit le plan au lieu de dépendre du tirage.
      const rightCount = Math.round(picked.length * step.accuracy);
      const outcome = shuffle(picked.map((_, i) => (i < rightCount ? "right" : step.kind === "exam" && i === picked.length - 1 ? "skipped" : "wrong")));
      const rows = picked.map((p, i) => {
        const own = choices.filter((c) => c.variantId === Number(p.variant_id));
        const skipped = outcome[i] === "skipped";
        const right = outcome[i] === "right";
        const answer = skipped ? null : right ? own.find((c) => c.correct)! : shuffle(own.filter((c) => !c.correct))[0];
        return {
          position: i + 1,
          questionId: Number(p.question_id),
          variantId: Number(p.variant_id),
          choiceOrder: shuffle(own.map((c) => c.id)),
          answerChoiceId: answer?.id ?? null,
          isCorrect: skipped ? null : right,
          answeredAt: skipped ? null : new Date(startedAt.getTime() + ((i + 1) / picked.length) * minutes * 60_000),
        };
      });

      const [attempt] = await db
        .insert(schema.attempts)
        .values({
          publicId: pid(), userId: user.id, levelId: user.levelId, kind: step.kind, domainId: null,
          locale: user.locale, units: user.units, size: rows.length,
          passPercent: step.kind === "exam" ? format!.passPercent : null,
          startedAt, finishedAt,
          deadlineAt: step.kind === "exam" ? new Date(startedAt.getTime() + format!.durationMinutes * 60_000) : null,
          correctCount: rows.filter((r) => r.isCorrect).length,
        })
        .returning();
      await db.insert(schema.attemptQuestions).values(rows.map((r) => ({ ...r, attemptId: attempt.id })));
      created++;
    }
    console.log(`${created} séance(s) de démonstration ajoutée(s) au compte.`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
