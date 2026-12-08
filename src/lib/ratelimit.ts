import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";

/**
 * Compteur à fenêtre fixe dans PostgreSQL.
 * Retourne true si la requête est autorisée.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const rows = await db.execute<{ count: number }>(sql`
    insert into rate_limits (key, window_start, count)
    values (
      ${key},
      to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds}),
      1
    )
    on conflict (key, window_start) do update set count = rate_limits.count + 1
    returning count
  `);
  return Number(rows[0]?.count ?? 1) <= limit;
}

export async function purgeRateLimits(): Promise<void> {
  await db.execute(sql`delete from rate_limits where window_start < now() - interval '2 days'`);
}
