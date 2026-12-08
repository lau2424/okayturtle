// Référentiel commun : fédérations, domaines et niveaux.
// Sans danger pour une base existante : n'ajoute que ce qui manque, ne supprime et ne modifie rien.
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

export async function ensureReference(db: PostgresJsDatabase<typeof schema>) {
  const domainIds = new Map<string, number>();
  for (const [i, [code, safety]] of DOMAINS.entries()) {
    await db.insert(schema.domains).values({ code, safety, position: i }).onConflictDoNothing();
    const [d] = await db.select().from(schema.domains).where(eq(schema.domains.code, code)).limit(1);
    domainIds.set(code, d.id);
  }
  // Les noms de niveaux sont provisoires : les vrais noms se saisissent dans l'admin (Formats d'examen).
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
          .values({ publicId: pid(), federationId: fed.id, tier, name: tier === "divemaster" ? "Divemaster level" : "Instructor level" })
          .returning();
      }
      levels.push({ id: level.id, tier, federation: code });
    }
  }
  return { domainIds, levels };
}
