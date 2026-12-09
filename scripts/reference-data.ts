// Référentiel commun : fédérations, domaines et niveaux.
// Sans danger pour une base existante : n'ajoute que ce qui manque et ne supprime rien.
// Seule modification : un niveau encore au nom provisoire reçoit son vrai nom.
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../src/lib/db/schema";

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
