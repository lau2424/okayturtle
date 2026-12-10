import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { rateLimit } from "./ratelimit";
import { eraseInactiveAccounts } from "./dal/account-erasure";

/**
 * Ménage périodique, au plus une fois par heure.
 * Déclenché par la tâche planifiée du serveur (app/api/cron/hourly), et aussi par le trafic :
 * sans tâche planifiée installée, le ménage continue de tourner.
 */
export async function runMaintenance(): Promise<void> {
  if (!(await rateLimit("maintenance", 1, 3600))) return;

  await db.execute(sql`delete from rate_limits where window_start < now() - interval '2 days'`);
  await db.execute(sql`delete from sessions where expires_at < now()`);
  await db.execute(sql`delete from magic_tokens where expires_at < now() - interval '1 day'`);
  await db.execute(sql`delete from stripe_events where processed_at < now() - interval '90 days'`);

  // Comptes créés par une demande de lien jamais confirmée.
  await db.execute(sql`
    delete from users u
    where u.verified_at is null and u.created_at < now() - interval '1 day'
      and not exists (select 1 from orders o where o.user_id = u.id)
  `);

  // Comptes inactifs depuis trois ans : effacés comme si leur titulaire les avait supprimés (page Confidentialité).
  await eraseInactiveAccounts();

  // Séances d'entraînement abandonnées depuis plus d'un jour : supprimées si aucune réponse,
  // clôturées sur les seules questions répondues sinon.
  await db.execute(sql`
    delete from attempts a
    where a.finished_at is null and a.kind <> 'exam' and a.started_at < now() - interval '1 day'
      and not exists (select 1 from attempt_questions aq where aq.attempt_id = a.id and aq.answer_choice_id is not null)
  `);
  await db.execute(sql`
    update attempts a
    set finished_at = now(),
        correct_count = (select count(*) from attempt_questions aq join questions q on q.id = aq.question_id
                         where aq.attempt_id = a.id and aq.is_correct = true and q.status <> 'retired'),
        size = (select count(*) from attempt_questions aq join questions q on q.id = aq.question_id
                where aq.attempt_id = a.id and aq.answer_choice_id is not null and q.status <> 'retired')
    where a.finished_at is null and a.kind <> 'exam' and a.started_at < now() - interval '1 day'
  `);
  // Examens blancs dont l'échéance est passée et que personne n'a rouverts.
  await db.execute(sql`
    update attempt_questions aq
    set is_correct = coalesce((select c.correct from choices c where c.id = aq.answer_choice_id), false)
    from attempts a
    where a.id = aq.attempt_id and a.finished_at is null and a.kind = 'exam' and a.deadline_at < now()
  `);
  await db.execute(sql`
    update attempts a
    set finished_at = a.deadline_at,
        correct_count = (select count(*) from attempt_questions aq join questions q on q.id = aq.question_id
                         where aq.attempt_id = a.id and aq.is_correct = true and q.status <> 'retired'),
        size = (select count(*) from attempt_questions aq join questions q on q.id = aq.question_id
                where aq.attempt_id = a.id and q.status <> 'retired')
    where a.finished_at is null and a.kind = 'exam' and a.deadline_at < now()
  `);
}
