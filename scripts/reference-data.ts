// Référentiel commun : fédérations, domaines, niveaux et format de l'examen blanc.
// Sans danger pour une base existante : n'ajoute que ce qui manque et ne supprime rien.
// Seules modifications : un niveau encore au nom provisoire reçoit son vrai nom, et un format d'examen
// de démonstration (ou absent) reçoit le format décidé. Un format réglé à la main dans l'admin n'est pas touché.
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../src/lib/db/schema";
import { EXAM_MINUTES, EXAM_PASS_PERCENT, EXAM_QUESTIONS, splitExamQuestions } from "../src/lib/exam-format";

export const pid = () => randomBytes(16).toString("base64url");

export const FEDERATIONS: [string, string, string, string][] = [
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

export const DOMAINS: [string, boolean][] = [
  ["physics", true],
  ["physiology", true],
  ["decompression", true],
  ["equipment", false],
  ["environment", false],
  ["skills", false],
  ["standards", false],
];

export const TIERS = ["divemaster", "instructor"] as const;

const GENERIC_LEVEL_NAMES = { divemaster: "Divemaster level", instructor: "Instructor level" } as const;

// Noms réels des niveaux, relevés le 2026-12-08 sur les sites des fédérations (détail et réserves : docs/04).
// Le premier est le niveau de guide (palier Divemaster), le second le premier niveau de moniteur.
export const LEVEL_NAMES: Record<string, { divemaster: string; instructor: string }> = {
  padi: { divemaster: "Divemaster", instructor: "Open Water Scuba Instructor" },
  ssi: { divemaster: "Divemaster", instructor: "Open Water Instructor" },
  naui: { divemaster: "Divemaster", instructor: "Instructor" },
  sdi: { divemaster: "Divemaster", instructor: "Open Water Scuba Diver Instructor" },
  raid: { divemaster: "Divemaster", instructor: "Open Water Instructor" },
  cmas: { divemaster: "Three Star Diver", instructor: "One Star Instructor" },
  ffessm: { divemaster: "Guide de Palanquée (Niveau 4)", instructor: "Moniteur Fédéral 1er degré (MF1)" },
  fsgt: { divemaster: "Guide de palanquée", instructor: "Moniteur fédéral 1er degré" },
  bsac: { divemaster: "Dive Leader", instructor: "Open Water Instructor" },
  vdst: { divemaster: "DTSA***", instructor: "Tauchlehrer* (TL1)" },
  fipsas: { divemaster: "3° Grado AR (P3)", instructor: "Istruttore di 1° Grado AR (M1)" },
  fedas: { divemaster: "Buceador 3 Estrellas", instructor: "Instructor 1 Estrella" },
  lifras: { divemaster: "Plongeur 3 étoiles", instructor: "Moniteur Club" },
  nelos: { divemaster: "3*-duiker", instructor: "1*-instructeur" },
};

export async function ensureReference(db: PostgresJsDatabase<typeof schema>) {
  const domainIds = new Map<string, number>();
  for (const [i, [code, safety]] of DOMAINS.entries()) {
    await db.insert(schema.domains).values({ code, safety, position: i }).onConflictDoNothing();
    const [d] = await db.select().from(schema.domains).where(eq(schema.domains.code, code)).limit(1);
    domainIds.set(code, d.id);
  }
  const levels: { id: number; tier: string; federation: string }[] = [];
  for (const [code, name, scope, units] of FEDERATIONS) {
    await db.insert(schema.federations).values({ publicId: pid(), code, name, scope, defaultUnits: units }).onConflictDoNothing();
    const [fed] = await db.select().from(schema.federations).where(eq(schema.federations.code, code)).limit(1);
    for (const tier of TIERS) {
      let [level] = await db
        .select()
        .from(schema.levels)
        .where(and(eq(schema.levels.federationId, fed.id), eq(schema.levels.tier, tier)))
        .limit(1);
      if (!level) {
        [level] = await db
          .insert(schema.levels)
          .values({ publicId: pid(), federationId: fed.id, tier, name: LEVEL_NAMES[code]?.[tier] ?? GENERIC_LEVEL_NAMES[tier] })
          .returning();
      }
      // Un niveau encore au nom provisoire reçoit son vrai nom. Un nom déjà personnalisé n'est pas touché.
      const real = LEVEL_NAMES[code]?.[tier];
      if (real && (level.name === GENERIC_LEVEL_NAMES[tier] || level.name === `${GENERIC_LEVEL_NAMES[tier]} (demo)`)) {
        await db.update(schema.levels).set({ name: real }).where(eq(schema.levels.id, level.id));
      }
      levels.push({ id: level.id, tier, federation: code });
    }
  }
  return { domainIds, levels };
}

/** Source inscrite sur un format posé par ce script : sert à le reconnaître et à le distinguer d'un réglage fait dans l'admin. */
export const STANDARD_FORMAT_SOURCE = `Format Okay Turtle : ${EXAM_QUESTIONS} questions à parts égales, ${EXAM_MINUTES} minutes, seuil ${EXAM_PASS_PERCENT} %`;
/** Domaines de théorie commune d'un examen blanc. Les standards s'y ajoutent pour les niveaux qui en ont (voir demo-standards). */
export const EXAM_DOMAINS = ["physics", "physiology", "decompression", "equipment", "environment", "skills"] as const;

type Db = PostgresJsDatabase<typeof schema>;

/** Pose le format décidé sur un niveau : durée, seuil, et les questions à parts égales entre les domaines donnés, dans cet ordre. */
export async function applyStandardFormat(db: Db, levelId: number, domainIdList: number[]): Promise<void> {
  const values = { durationMinutes: EXAM_MINUTES, passPercent: EXAM_PASS_PERCENT, source: STANDARD_FORMAT_SOURCE, isDemo: false };
  const [format] = await db
    .insert(schema.examFormats)
    .values({ levelId, ...values })
    .onConflictDoUpdate({ target: schema.examFormats.levelId, set: { ...values, updatedAt: new Date() } })
    .returning();
  const counts = splitExamQuestions(domainIdList.length);
  await db.delete(schema.examFormatDomains).where(eq(schema.examFormatDomains.formatId, format.id));
  await db.insert(schema.examFormatDomains).values(domainIdList.map((domainId, i) => ({ formatId: format.id, domainId, questionCount: counts[i] })));
}

/**
 * Donne le format décidé à chaque niveau qui n'a pas de format, ou seulement un format de démonstration.
 * Garde les domaines déjà présents (les standards de certaines fédérations), dans l'ordre du référentiel.
 * Retourne le nombre de formats posés.
 */
export async function ensureExamFormats(db: Db, domainIds: Map<string, number>, levels: { id: number }[]): Promise<number> {
  const order = DOMAINS.map(([code]) => domainIds.get(code)!);
  let changed = 0;
  for (const level of levels) {
    const [format] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, level.id)).limit(1);
    if (format && !format.isDemo) continue;
    const current = format ? (await db.select().from(schema.examFormatDomains).where(eq(schema.examFormatDomains.formatId, format.id))).map((p) => p.domainId) : [];
    const kept = order.filter((id) => current.includes(id));
    await applyStandardFormat(db, level.id, kept.length > 0 ? kept : EXAM_DOMAINS.map((code) => domainIds.get(code)!));
    changed++;
  }
  return changed;
}
