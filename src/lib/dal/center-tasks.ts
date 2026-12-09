import "server-only";
import { and, eq, gt, inArray, isNull, lte, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { appUrl } from "../config";
import { audit } from "../audit";
import { hashToken, newSecretToken } from "../ids";
import { sendInvitationEmails, sendInvitationsCancelledEmail, sendLotExpiringEmail, type InvitationEmail } from "../email";
import type { AccessTier } from "../access-window";
import { cancelExcessInvitations, lockCenter } from "./center-stock";
import { invitationUrl, tierLabel } from "./center-invitations";

// Tâches de l'heure pour les centres (section « Tâches planifiées » de docs/21).
// Chacune est rejouable : un passage en retard ou en double ne fait rien de plus.

const DAY_MS = 86_400_000;
export const REMINDER_AFTER_DAYS = 7;
export const EXPIRY_ALERT_DAYS = 30;

export type CenterTaskReport = { expiredLots: number; cancelled: number; reminders: number; alerts: number };

export async function runCenterTasks(): Promise<CenterTaskReport> {
  const expired = await handleExpiredLots();
  const reminders = await sendReminders();
  const alerts = await sendExpiryAlerts();
  return { expiredLots: expired.lots, cancelled: expired.cancelled, reminders, alerts };
}

async function manager(centerId: number) {
  const [row] = await db
    .select({ email: schema.users.email, locale: schema.users.locale, blocked: schema.users.blocked, name: schema.diveCenters.name })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(eq(schema.diveCenters.id, centerId))
    .limit(1);
  if (!row || row.blocked) return null;
  const locale = row.locale === "fr" ? "fr" : "en";
  return { ...row, locale, url: `${appUrl()}/${locale}/center` };
}

/**
 * Lots expirés avec des unités restantes : les unités perdues sont inscrites au journal (une seule fois par lot),
 * puis les invitations en attente au-delà du disponible sont annulées et le centre prévenu (règle 4).
 * Le stock, lui, se lit déjà sur la date : cette tâche ne fait que tenir le journal et les invitations à jour.
 */
async function handleExpiredLots(): Promise<{ lots: number; cancelled: number }> {
  const lots = await db.execute<{ id: number; center_id: number; tier: string }>(sql`
    select o.id, o.center_id, o.tier
    from center_orders o
    where o.status = 'paid' and o.expires_at <= now()
      and not exists (select 1 from center_unit_movements m where m.order_id = o.id and m.kind in ('expiry', 'closure'))
  `);
  let cancelledTotal = 0;
  for (const lot of lots) {
    const centerId = Number(lot.center_id);
    const cancelled = await db.transaction(async (tx) => {
      await lockCenter(tx, centerId);
      // Relu sous verrou : un remboursement ou une contestation a pu changer le lot depuis la liste.
      const [row] = await tx.execute<{ status: string; units_left: number; done: number }>(sql`
        select status, (pack_size - units_used - units_refunding - units_refunded)::int as units_left,
               (select count(*)::int from center_unit_movements where order_id = ${lot.id} and kind in ('expiry', 'closure')) as done
        from center_orders where id = ${lot.id} for update
      `);
      if (!row || row.status !== "paid" || Number(row.done) > 0) return [];
      // Mouvement écrit même à zéro : il marque le lot comme traité.
      await tx.insert(schema.centerUnitMovements).values({ centerId, orderId: Number(lot.id), kind: "expiry", quantity: -Number(row.units_left) });
      return cancelExcessInvitations(tx, centerId, lot.tier as AccessTier);
    });
    if (cancelled.length > 0) {
      cancelledTotal += cancelled.length;
      await audit(null, "center.invite.cancelled.expiry", `center-id:${centerId} n=${cancelled.length}`);
      const m = await manager(centerId);
      if (m) await sendInvitationsCancelledEmail(m.email, m.locale, m.name, "expiry", cancelled, m.url).catch(() => audit(null, "email.failed", "invitations annulées"));
    }
  }
  return { lots: lots.length, cancelled: cancelledTotal };
}

/**
 * Rappel, une seule fois, 7 jours après l'envoi d'une invitation toujours en attente, d'un centre toujours validé.
 * Le rappel porte un second jeton : le lien du premier e-mail reste valable. La date d'envoi du rappel est posée
 * avant l'envoi, dans la même requête que le choix : deux passages simultanés n'envoient pas deux rappels.
 * Elle est retirée si l'envoi échoue, pour un nouvel essai à l'heure suivante.
 */
async function sendReminders(): Promise<number> {
  const due = await db
    .select({ id: schema.centerInvitations.id })
    .from(schema.centerInvitations)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerInvitations.centerId))
    .where(
      and(
        eq(schema.centerInvitations.status, "pending"),
        isNull(schema.centerInvitations.reminderSentAt),
        lte(schema.centerInvitations.sentAt, new Date(Date.now() - REMINDER_AFTER_DAYS * DAY_MS)),
        gt(schema.centerInvitations.expiresAt, new Date()),
        eq(schema.diveCenters.status, "approved"),
      ),
    )
    .limit(500);
  const messages: { id: number; email: InvitationEmail }[] = [];
  for (const { id } of due) {
    const token = newSecretToken();
    const tokenHash = hashToken(token);
    const [inv] = await db
      .update(schema.centerInvitations)
      .set({ reminderSentAt: new Date(), reminderTokenHash: tokenHash })
      // Mêmes conditions qu'à la sélection : un renvoi entre-temps (nouvelle date d'envoi) n'est pas rappelé.
      .where(
        and(
          eq(schema.centerInvitations.id, id),
          isNull(schema.centerInvitations.reminderSentAt),
          eq(schema.centerInvitations.status, "pending"),
          lte(schema.centerInvitations.sentAt, new Date(Date.now() - REMINDER_AFTER_DAYS * DAY_MS)),
          gt(schema.centerInvitations.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!inv) continue;
    const [center] = await db.select({ name: schema.diveCenters.name }).from(schema.diveCenters).where(eq(schema.diveCenters.id, inv.centerId)).limit(1);
    const key = "r" + tokenHash.slice(0, 31);
    messages.push({
      id: inv.id,
      email: {
        to: inv.email, locale: inv.locale, centerName: center?.name ?? "", tierLabel: tierLabel(inv.locale, inv.tier as AccessTier),
        url: invitationUrl(inv.locale, token), key, reminderUntil: inv.expiresAt,
      },
    });
  }
  if (messages.length === 0) return 0;
  const failed = await sendInvitationEmails(messages.map((m) => m.email));
  // Un rappel qui n'est pas parti sera retenté au prochain passage : sa marque d'envoi et son jeton sont retirés.
  const retry = messages.filter((m) => failed.has(m.email.key)).map((m) => m.id);
  if (retry.length > 0) {
    await db.update(schema.centerInvitations).set({ reminderSentAt: null, reminderTokenHash: null }).where(inArray(schema.centerInvitations.id, retry));
  }
  await audit(null, "center.invite.reminders", `n=${messages.length} failed=${failed.size}`);
  return messages.length - failed.size;
}

/** Alerte au centre 30 jours avant l'expiration d'un lot qui a encore des unités (règle 5). Une seule fois par lot. */
async function sendExpiryAlerts(): Promise<number> {
  const lots = await db
    .update(schema.centerOrders)
    .set({ expiryAlertSentAt: new Date() })
    .where(
      and(
        eq(schema.centerOrders.status, "paid"),
        isNull(schema.centerOrders.expiryAlertSentAt),
        gt(schema.centerOrders.expiresAt, new Date()),
        lte(schema.centerOrders.expiresAt, new Date(Date.now() + EXPIRY_ALERT_DAYS * DAY_MS)),
        sql`${schema.centerOrders.packSize} - ${schema.centerOrders.unitsUsed} - ${schema.centerOrders.unitsRefunding} - ${schema.centerOrders.unitsRefunded} > 0`,
      ),
    )
    .returning();
  let sent = 0;
  for (const lot of lots) {
    const m = await manager(lot.centerId);
    if (!m) continue;
    const left = lot.packSize - lot.unitsUsed - lot.unitsRefunding - lot.unitsRefunded;
    try {
      await sendLotExpiringEmail(m.email, m.locale, m.name, left, lot.tier as AccessTier, lot.expiresAt!, m.url, `lot-expiry/${lot.publicId}`);
      sent++;
    } catch {
      await audit(null, "email.failed", "alerte d'expiration de lot");
      // L'alerte n'est pas partie : la marque est retirée, elle sera retentée au prochain passage.
      await db.update(schema.centerOrders).set({ expiryAlertSentAt: null }).where(eq(schema.centerOrders.id, lot.id));
    }
  }
  return sent;
}
