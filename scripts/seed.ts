// Données de démonstration pour le développement. À ne pas lancer en production.
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";
import { mockQuestions } from "./mock-questions";

if (process.env.NODE_ENV === "production") throw new Error("Seed de démonstration interdit en production");

const pid = () => randomBytes(16).toString("base64url");
const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle({ client, schema });

const FEDERATIONS: [string, string, string, string][] = [
  ["padi", "PADI", "International", "metric"],
  ["ssi", "SSI", "International", "metric"],
  ["naui", "NAUI", "International", "imperial"],
  ["sdi", "SDI", "International", "metric"],
  ["raid", "RAID", "International", "metric"],
  ["cmas", "CMAS", "International", "metric"],
  ["ffessm", "FFESSM", "France", "metric"],
  ["fsgt", "FSGT", "France", "metric"],
  ["bsac", "BSAC", "United Kingdom", "metric"],
  ["vdst", "VDST", "Deutschland", "metric"],
  ["fipsas", "FIPSAS", "Italia", "metric"],
  ["fedas", "FEDAS", "España", "metric"],
  ["lifras", "LIFRAS", "Belgique", "metric"],
  ["nelos", "NELOS", "België", "metric"],
];

const DOMAINS: [string, boolean][] = [
  ["physics", true],
  ["physiology", true],
  ["decompression", true],
  ["equipment", false],
  ["environment", false],
  ["skills", false],
  ["standards", false],
];

async function main() {
  await db.execute(sql`
    truncate table attempt_questions, attempts, reports, question_scopes, choice_texts, choices,
      question_texts, question_variants, questions, exam_format_domains, exam_formats,
      entitlements, orders, stripe_events, magic_tokens, sessions, users, levels, federations,
      domains, audit_log, rate_limits restart identity cascade
  `);

  const domainIds = new Map<string, number>();
  for (const [i, [code, safety]] of DOMAINS.entries()) {
    const [d] = await db.insert(schema.domains).values({ code, safety, position: i }).returning();
    domainIds.set(code, d.id);
  }

  // Les noms de niveaux et les formats ci-dessous sont des valeurs de démonstration.
  // Les vraies valeurs viendront des documents du porteur du projet (docs/04).
  const levelIds: number[] = [];
  for (const [code, name, scope, units] of FEDERATIONS) {
    const [fed] = await db
      .insert(schema.federations)
      .values({ publicId: pid(), code, name, scope, defaultUnits: units })
      .returning();
    for (const tier of ["divemaster", "instructor"] as const) {
      const [level] = await db
        .insert(schema.levels)
        .values({
          publicId: pid(),
          federationId: fed.id,
          name: tier === "divemaster" ? "Divemaster level (demo)" : "Instructor level (demo)",
          tier,
        })
        .returning();
      levelIds.push(level.id);
      const perDomain = tier === "divemaster" ? 2 : 3;
      const [format] = await db
        .insert(schema.examFormats)
        .values({
          levelId: level.id,
          durationMinutes: tier === "divemaster" ? 15 : 25,
          passPercent: 75,
          source: "Valeurs de démonstration, non officielles",
          isDemo: true,
        })
        .returning();
      for (const code of ["physics", "physiology", "decompression", "equipment", "environment", "skills"]) {
        await db
          .insert(schema.examFormatDomains)
          .values({ formatId: format.id, domainId: domainIds.get(code)!, questionCount: perDomain });
      }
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

  console.log(`Seed terminé : ${FEDERATIONS.length} fédérations, ${levelIds.length} niveaux, ${count} questions de démonstration.`);
  await client.end();
}

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
