import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { runMaintenance } from "./maintenance";
import { runCenterTasks } from "./dal/center-tasks";

/**
 * Secret de la tâche planifiée. Comparé en temps constant, sur des empreintes de même longueur.
 * Sans secret configuré, la route est fermée.
 */
export function cronAuthorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (secret.length < 32 || !header?.startsWith("Bearer ")) return false;
  const given = createHash("sha256").update(header.slice("Bearer ".length)).digest();
  const expected = createHash("sha256").update(secret).digest();
  return timingSafeEqual(given, expected);
}

/** Traitements de l'heure : ménage, puis tâches des centres de plongée (expirations, rappels, alertes). */
export async function runHourlyTasks(): Promise<void> {
  await runMaintenance();
  const report = await runCenterTasks();
  console.log(`[cron] centres : ${JSON.stringify(report)}`);
}
