import "server-only";
import { cache } from "react";
import { and, asc, eq, or, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { isProd } from "../config";
import type { CurrentUser } from "./auth";

export type Tier = "divemaster" | "instructor";

/** Seul thème propre à une fédération. Tous les autres forment la théorie commune. */
export const STANDARDS_DOMAIN = "standards";

/** Fédérations qui ont au moins une question de standards validée. */
async function federationsWithStandards(): Promise<Set<number>> {
  const rows = await db.execute<{ id: number }>(sql`
    select distinct l.federation_id as id
    from questions q
    join domains d on d.id = q.domain_id and d.code = ${STANDARDS_DOMAIN}
    join question_scopes s on s.question_id = q.id
    join levels l on l.id = s.level_id
    where q.status = 'validated' ${isProd ? sql`and q.is_mock = false` : sql``}
  `);
  return new Set(rows.map((r) => Number(r.id)));
}

export type FormatDTO = {
  durationMinutes: number;
  passPercent: number;
  totalQuestions: number;
  isDemo: boolean;
};

export async function listFederations() {
  const [rows, ready] = await Promise.all([
    db
      .select({ id: schema.federations.id, publicId: schema.federations.publicId, code: schema.federations.code, name: schema.federations.name, scope: schema.federations.scope })
      .from(schema.federations)
      .where(eq(schema.federations.active, true))
      .orderBy(asc(schema.federations.id)),
    federationsWithStandards(),
  ]);
  // L'identifiant interne ne sort pas d'ici.
  return rows.map((r) => ({ publicId: r.publicId, code: r.code, name: r.name, scope: r.scope, standardsReady: ready.has(r.id) }));
}

async function formatForLevel(levelId: number): Promise<FormatDTO | null> {
  const [f] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, levelId)).limit(1);
  if (!f) return null;
  const [sum] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.examFormatDomains.questionCount}), 0)::int` })
    .from(schema.examFormatDomains)
    .where(eq(schema.examFormatDomains.formatId, f.id));
  return {
    durationMinutes: f.durationMinutes,
    passPercent: f.passPercent,
    totalQuestions: sum?.total ?? 0,
    isDemo: f.isDemo,
  };
}

/**
 * Fédération et ses niveaux, trouvée par son code (adresse lisible : /start/padi) ou par son identifiant public
 * (anciennes adresses). Mis en cache le temps d'une requête : la page et ses métadonnées lisent la même fiche.
 */
export const getFederationWithLevels = cache(async (codeOrPublicId: string) => {
  const [fed] = await db
    .select()
    .from(schema.federations)
    .where(and(or(eq(schema.federations.code, codeOrPublicId), eq(schema.federations.publicId, codeOrPublicId)), eq(schema.federations.active, true)))
    .limit(1);
  if (!fed) return null;
  const levels = await db
    .select()
    .from(schema.levels)
    .where(and(eq(schema.levels.federationId, fed.id), eq(schema.levels.active, true)))
    .orderBy(asc(schema.levels.id));
  const out = [];
  for (const l of levels) {
    out.push({
      publicId: l.publicId,
      name: l.name,
      tier: l.tier as Tier,
      format: await formatForLevel(l.id),
    });
  }
  return { code: fed.code, name: fed.name, standardsReady: (await federationsWithStandards()).has(fed.id), levels: out };
});

/** Enregistre le niveau choisi par l'utilisateur connecté. */
export async function setUserLevel(user: CurrentUser, levelPublicId: string): Promise<boolean> {
  const [level] = await db
    .select({ id: schema.levels.id, federationId: schema.levels.federationId })
    .from(schema.levels)
    .where(and(eq(schema.levels.publicId, levelPublicId), eq(schema.levels.active, true)))
    .limit(1);
  if (!level) return false;
  const [fed] = await db.select().from(schema.federations).where(eq(schema.federations.id, level.federationId)).limit(1);
  // Les unités suivent la fédération tant que l'utilisateur ne les a pas choisies lui-même.
  const [row] = await db.select({ unitsSet: schema.users.unitsSet }).from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  const units = fed?.defaultUnits === "imperial" ? "imperial" : "metric";
  await db
    .update(schema.users)
    .set(row?.unitsSet ? { levelId: level.id } : { levelId: level.id, units })
    .where(eq(schema.users.id, user.id));
  return true;
}

export type LevelSummary = {
  levelId: number;
  federationName: string;
  levelName: string;
  tier: Tier;
  format: FormatDTO | null;
};

export async function getLevelSummary(levelId: number | null): Promise<LevelSummary | null> {
  if (!levelId) return null;
  const [row] = await db
    .select({
      levelId: schema.levels.id,
      levelName: schema.levels.name,
      tier: schema.levels.tier,
      federationName: schema.federations.name,
    })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(eq(schema.levels.id, levelId))
    .limit(1);
  if (!row) return null;
  return {
    levelId: row.levelId,
    federationName: row.federationName,
    levelName: row.levelName,
    tier: row.tier as Tier,
    format: await formatForLevel(row.levelId),
  };
}

/** Domaines qui ont au moins une question validée pour ce niveau. */
export async function listDomainsForLevel(levelId: number): Promise<{ code: string; count: number }[]> {
  const rows = await db.execute<{ code: string; count: number }>(sql`
    select d.code, count(distinct q.id)::int as count
    from domains d
    join questions q on q.domain_id = d.id and q.status = 'validated' ${isProd ? sql`and q.is_mock = false` : sql``}
    join question_scopes s on s.question_id = q.id and s.level_id = ${levelId}
    group by d.code, d.position
    order by d.position
  `);
  return rows.map((r) => ({ code: r.code, count: Number(r.count) }));
}
