// QUESTIONS DE STANDARDS DE DÉMONSTRATION.
// Leur contenu est volontairement factice : elles ne décrivent aucune règle réelle d'une fédération.
// Elles servent à tester l'entrée « Standards », la mention « standards à venir » et l'examen blanc.
// Marquées isMock : jamais servies en production.
import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../src/lib/db/schema";
import { EXAM_DOMAINS, STANDARD_FORMAT_SOURCE, applyStandardFormat, pid } from "./reference-data";

/** Fédérations qui reçoivent des standards de démonstration. Les autres restent « à venir », pour tester les deux cas. */
export const DEMO_STANDARDS_FEDERATIONS = ["padi", "ssi"] as const;
export const DEMO_STANDARDS_PER_FEDERATION = 24;

type Level = { id: number; tier: string; federation: string };

export function demoStandardsTexts(name: string, n: number) {
  return {
    en: {
      stem: `Demo standards question ${n} for ${name}. This is placeholder content, not a real rule. Which option is marked as correct?`,
      choices: [`Option marked correct (${n})`, `Option marked wrong A (${n})`, `Option marked wrong B (${n})`, `Option marked wrong C (${n})`],
      explanation: `Placeholder explanation ${n}. Real ${name} standards questions will be written from the official document and will replace this one.`,
    },
    fr: {
      stem: `Question de standards de démonstration ${n} pour ${name}. Contenu factice, ce n'est pas une règle réelle. Quelle proposition est marquée comme correcte ?`,
      choices: [`Proposition marquée correcte (${n})`, `Proposition marquée fausse A (${n})`, `Proposition marquée fausse B (${n})`, `Proposition marquée fausse C (${n})`],
      explanation: `Explication factice ${n}. Les vraies questions de standards ${name} seront rédigées à partir du document officiel et remplaceront celle-ci.`,
    },
  };
}

/** Ajoute ce qui manque, sans rien effacer. Renvoie le nombre de questions créées. */
export async function addDemoStandards(db: PostgresJsDatabase<typeof schema>, domainIds: Map<string, number>, levels: Level[]): Promise<number> {
  const domainId = domainIds.get("standards")!;
  let created = 0;
  for (const code of DEMO_STANDARDS_FEDERATIONS) {
    const [fed] = await db.select().from(schema.federations).where(eq(schema.federations.code, code)).limit(1);
    const scope = levels.filter((l) => l.federation === code);
    if (!fed || scope.length === 0) continue;

    for (let n = 1; n <= DEMO_STANDARDS_PER_FEDERATION; n++) {
      const importKey = `demo.standards.${code}.${String(n).padStart(2, "0")}`;
      const [existing] = await db.select({ id: schema.questions.id }).from(schema.questions).where(eq(schema.questions.importKey, importKey)).limit(1);
      if (existing) continue;
      const texts = demoStandardsTexts(fed.name, n);
      const [q] = await db
        .insert(schema.questions)
        .values({ publicId: pid(), domainId, difficulty: 1, safety: false, isCalc: false, status: "validated", sourceRef: "DEMO", isMock: true, importKey })
        .returning();
      const [variant] = await db.insert(schema.questionVariants).values({ questionId: q.id, units: "any" }).returning();
      for (const locale of ["en", "fr"] as const) {
        await db.insert(schema.questionTexts).values({ variantId: variant.id, locale, stem: texts[locale].stem, explanation: texts[locale].explanation, status: "published" });
      }
      for (let i = 0; i < 4; i++) {
        const [choice] = await db.insert(schema.choices).values({ publicId: pid(), variantId: variant.id, position: i, correct: i === 0 }).returning();
        for (const locale of ["en", "fr"] as const) await db.insert(schema.choiceTexts).values({ choiceId: choice.id, locale, text: texts[locale].choices[i] });
      }
      await db.insert(schema.questionScopes).values(scope.map((l) => ({ questionId: q.id, levelId: l.id })));
      created++;
    }

    // L'examen blanc de ces fédérations inclut des standards, pour tester le mélange.
    // Seulement sur un format posé par le référentiel : un format réglé dans l'admin n'est pas touché.
    for (const level of scope) {
      const [format] = await db.select().from(schema.examFormats).where(and(eq(schema.examFormats.levelId, level.id), eq(schema.examFormats.source, STANDARD_FORMAT_SOURCE))).limit(1);
      if (!format) continue;
      await applyStandardFormat(db, level.id, [...EXAM_DOMAINS.map((c) => domainIds.get(c)!), domainId]);
    }
  }
  return created;
}
