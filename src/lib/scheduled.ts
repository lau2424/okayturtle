import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { runMaintenance } from "./maintenance";
import { runCenterTasks } from "./dal/center-tasks";
import { sendAccessEndedEmails } from "./dal/lifecycle-emails";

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

/** Traitements de l'heure : ménage, e-mails de fin d'accès, puis tâches des centres de plongée (expirations, rappels, alertes). */
export async function runHourlyTasks(): Promise<void> {
  // Les deux traitements sont indépendants : un ménage en échec ne doit pas faire sauter les tâches des centres.
  let failure: unknown = null;
  try {
    await runMaintenance();
  } catch (e) {
    failure = e;
    console.error("[cron] échec du ménage");
  }
  try {
    console.log(`[cron] e-mails de fin d'accès : ${await sendAccessEndedEmails()}`);
  } catch (e) {
    failure ??= e;
    console.error("[cron] échec des e-mails de fin d'accès");
  }
  const report = await runCenterTasks();
  console.log(`[cron] centres : ${JSON.stringify(report)}`);
  // L'échec remonte quand même : la route répond 500 et il reste visible dans les journaux.
  if (failure) throw failure;
}
