// Données de démonstration pour le développement. À ne pas lancer en production.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";
import { mockQuestions } from "./mock-questions";
import { FEDERATIONS, ensureReference, pid } from "./reference-data";
import { addDemoStandards } from "./demo-standards";

if (process.env.NODE_ENV === "production") throw new Error("Seed de démonstration interdit en production");

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle({ client, schema });

async function main() {
  // Garde-fous : ce script efface toute la base. Il refuse tout ce qui ne ressemble pas à un poste de développement.
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
    throw new Error(`Seed refusé : la base visée (${host}) n'est pas locale.`);
  }
  const [real] = await db.execute<{ n: number }>(sql`
    select (select count(*) from orders where stripe_session_id is not null and stripe_session_id not like 'cs_test_%')::int as n
  `).catch(() => [{ n: 0 }]);
  if (Number(real?.n ?? 0) > 0) throw new Error("Seed refusé : cette base contient de vraies commandes.");

  await db.execute(sql`
    truncate table attempt_questions, attempts, reports, question_scopes, choice_texts, choices,
      question_texts, question_variants, questions, exam_format_domains, exam_formats,
      entitlements, orders, stripe_events, magic_tokens, sessions, users, levels, federations,
      domains, audit_log, rate_limits restart identity cascade
  `);

  const { domainIds, levels } = await ensureReference(db);
  const levelIds = levels.map((l) => l.id);

  // Formats de démonstration : les vraies valeurs viendront des documents du porteur du projet (docs/04).
  for (const level of levels) {
    const perDomain = level.tier === "divemaster" ? 2 : 3;
    const [format] = await db
      .insert(schema.examFormats)
      .values({
        levelId: level.id,
        durationMinutes: level.tier === "divemaster" ? 15 : 25,
        passPercent: 75,
        source: "Valeurs de démonstration, non officielles",
        isDemo: true,
      })
      .returning();
    for (const code of ["physics", "physiology", "decompression", "equipment", "environment", "skills"]) {
      await db.insert(schema.examFormatDomains).values({ formatId: format.id, domainId: domainIds.get(code)!, questionCount: perDomain });
    }
  }

  let count = 0;
  for (const mq of mockQuestions) {
    const [q] = await db
      .insert(schema.questions)
      .values({
        publicId: pid(),
        domainId: domainIds.get(mq.domain)!,
        difficulty: mq.difficulty,
        safety: mq.safety,
        isCalc: mq.calc,
        status: "validated",
        sourceRef: "DEMO",
        isMock: true,
      })
      .returning();
    for (const v of mq.variants) {
      const [variant] = await db.insert(schema.questionVariants).values({ questionId: q.id, units: v.units }).returning();
      for (const locale of ["en", "fr"] as const) {
        await db
          .insert(schema.questionTexts)
          .values({ variantId: variant.id, locale, stem: v[locale].s, explanation: v[locale].e, status: "published" });
      }
      for (let i = 0; i < 4; i++) {
        const [choice] = await db
          .insert(schema.choices)
          .values({ publicId: pid(), variantId: variant.id, position: i, correct: i === 0 })
          .returning();
        for (const locale of ["en", "fr"] as const) {
          await db.insert(schema.choiceTexts).values({ choiceId: choice.id, locale, text: v[locale].c[i] });
        }
      }
    }
    await db.insert(schema.questionScopes).values(levelIds.map((levelId) => ({ questionId: q.id, levelId })));
    count++;
  }

  const standards = await addDemoStandards(db, domainIds, levels);

  console.log(`Seed terminé : ${FEDERATIONS.length} fédérations, ${levelIds.length} niveaux, ${count} questions de démonstration, ${standards} questions de standards factices.`);
  await client.end();
}

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
