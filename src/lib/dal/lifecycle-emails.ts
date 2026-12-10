import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { appUrl, freeQuota } from "../config";
import { isLocale } from "../i18n/config";
import { audit } from "../audit";
import { sendAccessActivatedEmail, sendAccessEndedEmail, sendWelcomeEmail, type LifecycleRecipient } from "../email";
import type { AccessTier } from "../access-window";

// E-mails de la vie du compte : bienvenue, accès ouvert, accès terminé.
// Aucun de ces envois ne doit faire échouer l'action qui le déclenche (connexion, webhook de paiement, activation) :
// un échec est inscrit au journal, sans adresse.

/** Un e-mail de fin d'accès n'est plus envoyé passé ce délai : après une panne de la tâche, il arriverait trop tard. */
const ENDED_EMAIL_MAX_DAYS = 3;

type Recipient = LifecycleRecipient & { publicId: string; pathLocale: string };

/** Destinataire, ou null si le compte ne doit pas recevoir d'e-mail (bloqué, supprimé, jamais confirmé). */
async function recipient(userId: number): Promise<Recipient | null> {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (!u || u.blocked || !u.verifiedAt) return null;
  return { to: u.email, locale: u.locale, firstName: u.firstName, publicId: u.publicId, pathLocale: isLocale(u.locale) ? u.locale : "en" };
}

/** Bienvenue, une seule fois : à appeler quand le compte vient d'être confirmé pour la première fois. */
export async function notifyWelcome(userId: number): Promise<void> {
  try {
    const r = await recipient(userId);
    if (!r) return;
    await sendWelcomeEmail(r, freeQuota(), `${appUrl()}/${r.pathLocale}/dashboard`, `welcome/${r.publicId}`);
  } catch {
    await audit(null, "email.failed", "bienvenue").catch(() => {});
  }
}

/** Accès ouvert par un achat, un centre ou l'admin. À appeler après la validation de la transaction qui ouvre le droit. */
export async function notifyAccessActivated(
  userId: number,
  access: { tier: AccessTier; endsAt: Date; centerName?: string | null; newAccount?: boolean; purchase?: boolean },
): Promise<void> {
  try {
    const r = await recipient(userId);
    if (!r) return;
    // La date de fin distingue deux ouvertures successives : un renvoi du même événement ne part pas en double.
    const { purchase, ...rest } = access;
    const details = purchase ? { ...rest, termsUrl: `${appUrl()}/${r.pathLocale}/legal/terms` } : rest;
    await sendAccessActivatedEmail(r, details, `${appUrl()}/${r.pathLocale}/dashboard`, `access-open/${r.publicId}/${access.endsAt.getTime()}`);
  } catch {
    await audit(null, "email.failed", "accès ouvert").catch(() => {});
  }
}

/**
 * Tâche de l'heure : un e-mail à chaque compte dont l'accès vient de se terminer et qui n'en a plus d'autre en cours.
 * Les droits terminés sont marqués d'abord, puis l'e-mail part : deux passages simultanés n'écrivent pas deux fois.
 * Un compte qui a encore un accès (prolongation, autre palier) ne reçoit rien : ses droits restent à regarder,
 * et l'e-mail partira à la fin du dernier.
 */
export async function sendAccessEndedEmails(): Promise<number> {
  const claimed = await db.execute<{ id: number; user_id: number; tier: string; ends_at: Date }>(sql`
    update entitlements e
    set ended_email_sent_at = now()
    where e.ended_email_sent_at is null and e.ends_at <= now()
      and not exists (select 1 from entitlements x where x.user_id = e.user_id and x.ends_at > now())
    returning e.id, e.user_id, e.tier, e.ends_at
  `);
  // Un e-mail par compte, pour le droit qui s'est terminé en dernier.
  const last = new Map<number, { id: number; tier: AccessTier; endsAt: Date }>();
  for (const row of claimed) {
    const endsAt = new Date(row.ends_at);
    const current = last.get(Number(row.user_id));
    if (!current || endsAt > current.endsAt) last.set(Number(row.user_id), { id: Number(row.id), tier: row.tier as AccessTier, endsAt });
  }
  let sent = 0;
  for (const [userId, ent] of last) {
    if (ent.endsAt.getTime() < Date.now() - ENDED_EMAIL_MAX_DAYS * 86_400_000) continue;
    try {
      const r = await recipient(userId);
      if (!r) continue;
      await sendAccessEndedEmail(r, ent.tier, `${appUrl()}/${r.pathLocale}/history`, `access-ended/${r.publicId}/${ent.endsAt.getTime()}`);
      sent++;
    } catch {
      await audit(null, "email.failed", "accès terminé").catch(() => {});
      // L'e-mail n'est pas parti : la marque est retirée, il sera retenté au prochain passage.
      await db.update(schema.entitlements).set({ endedEmailSentAt: null }).where(eq(schema.entitlements.id, ent.id));
    }
  }
  return sent;
}
