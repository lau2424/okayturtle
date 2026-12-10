import "server-only";
import { notifyAccessActivated } from "./lifecycle-emails";
import { and, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "../db";
import { hashToken, newPublicId, newSecretToken } from "../ids";
import { adminEmails, appUrl, canonicalEmail } from "../config";
import { audit } from "../audit";
import { sendInvitationEmails, type InvitationEmail } from "../email";
import type { AccessTier } from "../access-window";
import type { ParsedInviteList } from "../invite-list";
import { cancelExcessInvitations, getCenterStock, lockCenter, takeUnit } from "./center-stock";
import { rateLimit } from "../ratelimit";
import { openEntitlement } from "./entitlements";
import { notifyCancelled } from "./center-refunds";

// Invitations des centres et activation par l'élève (étape 3 de docs/21, règles 7 à 26).
// Aucune fonction de ce fichier ne lit la session : les actions passent l'identité du compte connecté.

export const INVITATION_DAYS = 14;
/** Envois et renvois par centre et par heure (Sécurité, docs/21) : le site ne sert pas de relais d'e-mails. */
export const MAX_INVITE_ACTIONS_PER_HOUR = 30;
/** Renvois d'une même invitation par jour. */
export const MAX_RESENDS_PER_DAY = 3;
const DAY_MS = 86_400_000;

const TIER_LABEL: Record<string, Record<AccessTier, string>> = {
  en: { divemaster: "Divemaster", instructor: "Instructor (Divemaster included)" },
  fr: { divemaster: "Divemaster", instructor: "Moniteur (Divemaster inclus)" },
};
export const tierLabel = (locale: string, tier: AccessTier) => (TIER_LABEL[locale] ?? TIER_LABEL.en)[tier];

export function invitationUrl(locale: string, token: string): string {
  return `${appUrl()}/${locale}/invite?token=${token}`;
}

/** Niveau prérempli : actif, et couvert par le palier de l'unité (une unité Divemaster ne prépare pas au moniteur). */
async function resolveLevel(levelPublicId: string | null, tier: AccessTier): Promise<number | null | "invalid"> {
  if (!levelPublicId) return null;
  const [level] = await db
    .select({ id: schema.levels.id, tier: schema.levels.tier, active: schema.levels.active, fedActive: schema.federations.active })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(eq(schema.levels.publicId, levelPublicId))
    .limit(1);
  if (!level || !level.active || !level.fedActive) return "invalid";
  if (tier === "divemaster" && level.tier !== "divemaster") return "invalid";
  return level.id;
}

/** Envoie les e-mails préparés et marque en échec ceux qui ne sont pas partis (règle 10). */
async function deliver(rows: { id: number; key: string; email: InvitationEmail }[]): Promise<Set<number>> {
  const failedKeys = await sendInvitationEmails(rows.map((r) => r.email));
  const failedIds = new Set(rows.filter((r) => failedKeys.has(r.key)).map((r) => r.id));
  if (failedIds.size > 0) {
    await db
      .update(schema.centerInvitations)
      .set({ status: "failed" })
      .where(and(inArray(schema.centerInvitations.id, [...failedIds]), eq(schema.centerInvitations.status, "pending")));
  }
  return failedIds;
}

export type SendResult =
  | { ok: true; sent: string[]; failed: string[]; rejected: { email: string; reason: string }[] }
  | { ok: false; reason: "not-approved" | "level" | "too-many" | "empty" | "stock" | "limited"; missing?: number; rejected?: { email: string; reason: string }[] };

/**
 * Envoi d'invitations (règles 7 à 10). Le contrôle du disponible et la création des invitations se font
 * sous verrou du centre : deux envois simultanés ne dépassent jamais le stock. Rien n'est envoyé si la liste
 * dépasse le disponible (règle 8).
 */
export async function sendInvitations(
  centerId: number,
  actorUserId: number,
  input: { tier: AccessTier; levelPublicId: string | null; locale: string; list: ParsedInviteList },
): Promise<SendResult> {
  if (input.list.tooMany) return { ok: false, reason: "too-many" };
  if (!(await rateLimit(`center:invite:${centerId}`, MAX_INVITE_ACTIONS_PER_HOUR, 3600))) return { ok: false, reason: "limited" };
  const levelId = await resolveLevel(input.levelPublicId, input.tier);
  if (levelId === "invalid") return { ok: false, reason: "level" };
  const rejected: { email: string; reason: string }[] = [...input.list.rejected];

  type Row = { id: number; key: string; email: InvitationEmail };
  type Prepared = { error: "not-approved" | "empty" } | { error: "stock"; missing: number } | { error: null; rows: Row[]; centerPublicId: string };
  const prepared = await db.transaction(async (tx): Promise<Prepared> => {
    const center = await lockCenter(tx, centerId);
    if (!center || center.status !== "approved") return { error: "not-approved" };

    // Adresses qui ont déjà une invitation en attente de ce centre : retirées (règle 7).
    const canonicals = input.list.valid.map((v) => v.canonical);
    const pending = canonicals.length
      ? await tx
          .select({ canonical: schema.centerInvitations.emailCanonical })
          .from(schema.centerInvitations)
          .where(
            and(
              eq(schema.centerInvitations.centerId, centerId),
              eq(schema.centerInvitations.status, "pending"),
              sql`${schema.centerInvitations.expiresAt} > now()`,
              inArray(schema.centerInvitations.emailCanonical, canonicals),
            ),
          )
      : [];
    const pendingSet = new Set(pending.map((p) => p.canonical));
    const toSend = input.list.valid.filter((v) => {
      if (!pendingSet.has(v.canonical)) return true;
      rejected.push({ email: v.email, reason: "pending" });
      return false;
    });
    if (toSend.length === 0) return { error: "empty" };

    const stock = await getCenterStock(centerId, tx);
    const available = stock[input.tier].available;
    if (toSend.length > available) return { error: "stock", missing: toSend.length - available };

    const expiresAt = new Date(Date.now() + INVITATION_DAYS * DAY_MS);
    const rows: Row[] = [];
    for (const v of toSend) {
      const token = newSecretToken();
      const tokenHash = hashToken(token);
      const [inv] = await tx
        .insert(schema.centerInvitations)
        .values({
          publicId: newPublicId(), centerId, email: v.email, emailCanonical: v.canonical, tier: input.tier, levelId,
          locale: input.locale, tokenHash, expiresAt,
        })
        .returning({ id: schema.centerInvitations.id });
      const key = tokenHash.slice(0, 32);
      rows.push({
        id: inv.id,
        key,
        email: { to: v.email, locale: input.locale, centerName: center.name, tierLabel: tierLabel(input.locale, input.tier), url: invitationUrl(input.locale, token), key },
      });
    }
    return { error: null, rows, centerPublicId: center.publicId };
  });

  if (prepared.error !== null) {
    if (prepared.error === "stock") return { ok: false, reason: "stock", missing: prepared.missing, rejected };
    return prepared.error === "empty" ? { ok: false, reason: "empty", rejected } : { ok: false, reason: "not-approved" };
  }
  // Les e-mails partent après la transaction : on ne garde pas le verrou du centre pendant un appel réseau.
  const failedIds = await deliver(prepared.rows);
  await audit(actorUserId, "center.invite", `center:${prepared.centerPublicId} n=${prepared.rows.length}`);
  return {
    ok: true,
    sent: prepared.rows.filter((r) => !failedIds.has(r.id)).map((r) => r.email.to),
    failed: prepared.rows.filter((r) => failedIds.has(r.id)).map((r) => r.email.to),
    rejected,
  };
}

/**
 * Renvoi (règle 12) : nouveau jeton, l'ancien ne vaut plus, 14 jours de plus.
 * Une invitation expirée ou en échec ne comptait plus dans le disponible : il faut alors une place libre.
 */
export async function resendInvitation(centerId: number, actorUserId: number, invitationPublicId: string): Promise<"ok" | "not-found" | "stock" | "failed" | "limited"> {
  if (!(await rateLimit(`center:invite:${centerId}`, MAX_INVITE_ACTIONS_PER_HOUR, 3600))) return "limited";
  if (!(await rateLimit(`center:resend:${invitationPublicId}`, MAX_RESENDS_PER_DAY, 86_400))) return "limited";
  const prepared = await db.transaction(async (tx) => {
    const center = await lockCenter(tx, centerId);
    if (!center || center.status !== "approved") return null;
    const [inv] = await tx
      .select()
      .from(schema.centerInvitations)
      .where(and(eq(schema.centerInvitations.publicId, invitationPublicId), eq(schema.centerInvitations.centerId, centerId)))
      .limit(1);
    if (!inv || (inv.status !== "pending" && inv.status !== "failed")) return null;
    // Une seule invitation en attente par adresse et par centre (règle 7) : sinon l'élève activerait deux unités.
    const [other] = await tx
      .select({ id: schema.centerInvitations.id })
      .from(schema.centerInvitations)
      .where(
        and(
          eq(schema.centerInvitations.centerId, centerId),
          eq(schema.centerInvitations.emailCanonical, inv.emailCanonical),
          eq(schema.centerInvitations.status, "pending"),
          sql`${schema.centerInvitations.expiresAt} > now()`,
          sql`${schema.centerInvitations.id} <> ${inv.id}`,
        ),
      )
      .limit(1);
    if (other) return null;
    const counted = inv.status === "pending" && inv.expiresAt.getTime() > Date.now();
    if (!counted) {
      const stock = await getCenterStock(centerId, tx);
      if (stock[inv.tier as AccessTier].available < 1) return "stock" as const;
    }
    const token = newSecretToken();
    const tokenHash = hashToken(token);
    await tx
      .update(schema.centerInvitations)
      .set({ tokenHash, reminderTokenHash: null, status: "pending", expiresAt: new Date(Date.now() + INVITATION_DAYS * DAY_MS), sentAt: new Date(), reminderSentAt: null })
      .where(eq(schema.centerInvitations.id, inv.id));
    const key = tokenHash.slice(0, 32);
    return {
      id: inv.id,
      key,
      email: { to: inv.email, locale: inv.locale, centerName: center.name, tierLabel: tierLabel(inv.locale, inv.tier as AccessTier), url: invitationUrl(inv.locale, token), key },
    };
  });
  if (prepared === null) return "not-found";
  if (prepared === "stock") return "stock";
  const failed = await deliver([prepared]);
  await audit(actorUserId, "center.invite.resent", `center-invitation:${invitationPublicId}`);
  return failed.size > 0 ? "failed" : "ok";
}

/**
 * Annulation (règle 13) : le jeton ne vaut plus, la place revient dans le disponible.
 * Comme les autres gestes du centre, seulement pour un centre validé (règle 40).
 */
export async function cancelInvitation(centerId: number, actorUserId: number, invitationPublicId: string): Promise<boolean> {
  const rows = await db.transaction(async (tx) => {
    const center = await lockCenter(tx, centerId);
    if (!center || center.status !== "approved") return [];
    return tx
      .update(schema.centerInvitations)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(schema.centerInvitations.publicId, invitationPublicId),
          eq(schema.centerInvitations.centerId, centerId),
          inArray(schema.centerInvitations.status, ["pending", "failed"]),
        ),
      )
      .returning({ id: schema.centerInvitations.id });
  });
  if (rows.length === 0) return false;
  await audit(actorUserId, "center.invite.cancelled", `center-invitation:${invitationPublicId}`);
  return true;
}

export type InvitationState = "pending" | "expired" | "activated" | "cancelled" | "failed";

export type CenterInvitationRow = {
  publicId: string; email: string; tier: AccessTier; state: InvitationState; sentAt: Date; expiresAt: Date; activatedAt: Date | null;
  levelName: string | null;
};

/** Invitations d'un centre, les plus récentes d'abord. */
export async function listCenterInvitations(centerId: number): Promise<CenterInvitationRow[]> {
  const rows = await db
    .select({
      publicId: schema.centerInvitations.publicId, email: schema.centerInvitations.email, tier: schema.centerInvitations.tier,
      status: schema.centerInvitations.status, sentAt: schema.centerInvitations.sentAt, expiresAt: schema.centerInvitations.expiresAt,
      activatedAt: schema.centerInvitations.activatedAt, levelName: schema.levels.name,
    })
    .from(schema.centerInvitations)
    .leftJoin(schema.levels, eq(schema.levels.id, schema.centerInvitations.levelId))
    .where(eq(schema.centerInvitations.centerId, centerId))
    .orderBy(desc(schema.centerInvitations.sentAt))
    .limit(500);
  const now = Date.now();
  return rows.map((r) => ({
    publicId: r.publicId, email: r.email, tier: r.tier as AccessTier, sentAt: r.sentAt, expiresAt: r.expiresAt, activatedAt: r.activatedAt,
    levelName: r.levelName,
    state: r.status === "pending" && r.expiresAt.getTime() <= now ? "expired" : (r.status as InvitationState),
  }));
}

// ---------- Côté élève ----------

export type AccountState = "none" | "unverified" | "verified" | "blocked" | "admin";

export type InvitationView = {
  publicId: string;
  state: InvitationState | "center-unavailable";
  email: string;
  tier: AccessTier;
  centerName: string;
  level: { publicId: string; name: string; federation: string } | null;
  account: AccountState;
};

/** Invitation désignée par un jeton : celui de l'invitation ou celui du rappel. */
function byTokenHash(token: string): SQL {
  const h = hashToken(token);
  return or(eq(schema.centerInvitations.tokenHash, h), eq(schema.centerInvitations.reminderTokenHash, h))!;
}

async function viewWhere(where: SQL): Promise<InvitationView | null> {
  const [row] = await db
    .select({
      publicId: schema.centerInvitations.publicId, email: schema.centerInvitations.email, tier: schema.centerInvitations.tier,
      status: schema.centerInvitations.status, expiresAt: schema.centerInvitations.expiresAt,
      centerName: schema.diveCenters.name, centerStatus: schema.diveCenters.status,
      levelPublicId: schema.levels.publicId, levelName: schema.levels.name, levelActive: schema.levels.active, federation: schema.federations.name,
    })
    .from(schema.centerInvitations)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerInvitations.centerId))
    .leftJoin(schema.levels, eq(schema.levels.id, schema.centerInvitations.levelId))
    .leftJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(where)
    .limit(1);
  if (!row) return null;
  const [user] = await db
    .select({ verifiedAt: schema.users.verifiedAt, blocked: schema.users.blocked })
    .from(schema.users)
    .where(eq(schema.users.email, row.email))
    .limit(1);
  const account: AccountState = adminEmails().includes(row.email)
    ? "admin"
    : !user ? "none" : user.blocked ? "blocked" : user.verifiedAt ? "verified" : "unverified";
  let state: InvitationView["state"] = row.status as InvitationState;
  if (state === "pending" && row.expiresAt.getTime() <= Date.now()) state = "expired";
  if (state === "pending" && row.centerStatus !== "approved") state = "center-unavailable";
  return {
    publicId: row.publicId, state, email: row.email, tier: row.tier as AccessTier, centerName: row.centerName, account,
    level: row.levelPublicId && row.levelActive ? { publicId: row.levelPublicId, name: row.levelName!, federation: row.federation ?? "" } : null,
  };
}

/** Invitation lue depuis le lien de l'e-mail. Ne consomme rien : ouvrir la page n'active pas (règle 15). */
export function getInvitationByToken(token: string): Promise<InvitationView | null> {
  return viewWhere(byTokenHash(token));
}

/** Invitation lue par son identifiant public, pour un compte connecté qui revient après le lien magique. */
export function getInvitationByPublicId(publicId: string): Promise<InvitationView | null> {
  return viewWhere(eq(schema.centerInvitations.publicId, publicId));
}

export type ActivationResult =
  | { ok: true; userId: number; newAccount: boolean; tier: AccessTier; levelPublicId: string | null; centerName: string }
  | { ok: false; reason: "invalid" | "login-required" | "wrong-account" | "refused" | "no-stock" };

/**
 * Activation (règles 15 à 25). Tout se fait dans une transaction, sous verrou du centre puis de l'invitation :
 * deux clics simultanés ne débitent qu'une unité.
 * - `token` : lien de l'e-mail. Seulement pour une adresse sans compte confirmé (règle 17) ; le compte est créé ou confirmé.
 * - `session` : compte connecté dont l'adresse est celle de l'invitation (règles 18 et 19).
 * Le niveau prérempli est appliqué d'office à un nouveau compte, et à un compte existant seulement s'il l'accepte (règle 24).
 */
export async function activateInvitation(
  by: { token: string } | { publicId: string; sessionUserId: number },
  opts: { share: boolean; applyLevel: boolean; locale: string },
): Promise<ActivationResult> {
  const where = "token" in by ? byTokenHash(by.token) : eq(schema.centerInvitations.publicId, by.publicId);
  // Invitations annulées en passant (voir plus bas) : le centre est prévenu une fois la transaction validée.
  let swept: { centerId: number; emails: string[] } | null = null;
  let openedUntil: Date | null = null;

  const result = await db.transaction(async (tx): Promise<ActivationResult> => {
    // Ordre des verrous, le même partout : le centre, puis l'invitation. Sinon une activation et un renvoi
    // simultanés pourraient s'attendre l'un l'autre.
    const [found] = await tx.select({ centerId: schema.centerInvitations.centerId }).from(schema.centerInvitations).where(where).limit(1);
    if (!found) return { ok: false, reason: "invalid" } as const;
    const center = await lockCenter(tx, found.centerId);
    if (!center || center.status !== "approved") return { ok: false, reason: "invalid" } as const;
    // Un lot expiré ou remboursé depuis le dernier passage de la tâche : les invitations en trop sont annulées
    // d'abord, les plus récentes, comme le ferait la tâche (règle 4). Celle-ci peut en faire partie.
    const cancelled: string[] = [];
    for (const t of ["divemaster", "instructor"] as const) cancelled.push(...(await cancelExcessInvitations(tx, found.centerId, t)));
    swept = { centerId: found.centerId, emails: cancelled };
    const [inv] = await tx.select().from(schema.centerInvitations).where(where).for("update").limit(1);
    if (!inv || inv.status !== "pending" || inv.expiresAt.getTime() <= Date.now()) return { ok: false, reason: "invalid" } as const;
    if (adminEmails().includes(inv.email)) return { ok: false, reason: "refused" } as const;

    const [existing] = await tx.select().from(schema.users).where(eq(schema.users.email, inv.email)).for("update").limit(1);
    if (existing?.blocked) return { ok: false, reason: "refused" } as const;

    // Niveau prérempli : appliqué seulement s'il est toujours actif, avec sa fédération (règle 24). Les unités
    // suivent la fédération, comme au choix du niveau, sauf si l'élève les a choisies lui-même.
    const [level] = inv.levelId
      ? await tx
          .select({ id: schema.levels.id, publicId: schema.levels.publicId, units: schema.federations.defaultUnits })
          .from(schema.levels)
          .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
          .where(and(eq(schema.levels.id, inv.levelId), eq(schema.levels.active, true), eq(schema.federations.active, true)))
          .limit(1)
      : [];
    const units = level?.units === "imperial" ? "imperial" : "metric";
    const levelSet = (unitsSet: boolean) => (level ? (unitsSet ? { levelId: level.id } : { levelId: level.id, units }) : {});

    let userId: number;
    let newAccount = false;
    if ("token" in by) {
      // Le lien d'invitation ne vaut jamais connexion à un compte déjà confirmé.
      if (existing?.verifiedAt) return { ok: false, reason: "login-required" } as const;
      if (existing) {
        userId = existing.id;
        await tx.update(schema.users).set({ verifiedAt: new Date(), ...levelSet(existing.unitsSet) }).where(eq(schema.users.id, userId));
      } else {
        const [created] = await tx
          .insert(schema.users)
          .values({
            publicId: newPublicId(), email: inv.email, emailCanonical: canonicalEmail(inv.email), locale: opts.locale,
            verifiedAt: new Date(), ...levelSet(false),
          })
          // Deux activations simultanées pour la même nouvelle adresse (deux centres) : la seconde trouve le compte
          // créé et confirmé par la première, et demande donc une connexion, comme pour tout compte confirmé.
          .onConflictDoNothing({ target: schema.users.email })
          .returning({ id: schema.users.id });
        if (!created) return { ok: false, reason: "login-required" } as const;
        userId = created.id;
      }
      newAccount = true;
    } else {
      if (!existing || existing.id !== by.sessionUserId) return { ok: false, reason: "wrong-account" } as const;
      userId = existing.id;
      if (opts.applyLevel && level) await tx.update(schema.users).set(levelSet(existing.unitsSet)).where(eq(schema.users.id, userId));
    }

    const tier = inv.tier as AccessTier;
    const lotId = await takeUnit(tx, { centerId: inv.centerId, tier, kind: "activation", userId, actorUserId: userId, invitationId: inv.id });
    // Ne devrait pas arriver grâce au plafond (règle 8). Lever annule toute la transaction, compte créé compris.
    if (lotId === null) throw new NoStockError();

    const opened = await openEntitlement(tx, { userId, tier, source: "center", centerOrderId: lotId, centerInvitationId: inv.id });
    openedUntil = opened?.endsAt ?? null;
    await tx
      .update(schema.centerInvitations)
      .set({ status: "activated", activatedAt: new Date(), userId, orderId: lotId })
      .where(eq(schema.centerInvitations.id, inv.id));
    const now = new Date();
    await tx
      .insert(schema.centerStudents)
      .values({ centerId: inv.centerId, userId, shareConsentAt: opts.share ? now : null })
      .onConflictDoUpdate({
        target: [schema.centerStudents.centerId, schema.centerStudents.userId],
        // Un accord déjà donné n'est pas retiré par une nouvelle activation ; une case cochée le donne.
        set: opts.share ? { shareConsentAt: now, shareRevokedAt: null } : { centerId: inv.centerId },
      });

    return { ok: true, userId, newAccount, tier, levelPublicId: level?.publicId ?? null, centerName: center.name } as const;
  }).catch((e): ActivationResult => {
    // La transaction est annulée, les annulations d'invitations aussi : rien à annoncer.
    swept = null;
    if (e instanceof NoStockError) return { ok: false, reason: "no-stock" };
    throw e;
  });
  const done = swept as { centerId: number; emails: string[] } | null;
  if (done && done.emails.length > 0) {
    // Comme la tâche de l'heure (règle 4) : trace au journal et e-mail au gérant. Elle ne repassera pas sur ces invitations.
    const reason = (await hasUnprocessedExpiredLot(done.centerId)) ? "expiry" : "refund";
    await audit(null, `center.invite.cancelled.${reason}`, `center-id:${done.centerId} n=${done.emails.length}`);
    await notifyCancelled(done.centerId, reason, done.emails);
  }
  // Accès ouvert : e-mail à l'élève. Pour un compte créé par l'invitation, il tient aussi lieu de bienvenue.
  const until = openedUntil as Date | null;
  if (result.ok && until) await notifyAccessActivated(result.userId, { tier: result.tier, endsAt: until, centerName: result.centerName, newAccount: result.newAccount });
  return result;
}

/** Vrai si un lot du centre a expiré sans que la tâche de l'heure l'ait encore inscrit au journal. */
async function hasUnprocessedExpiredLot(centerId: number): Promise<boolean> {
  const [row] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from center_orders o
    where o.center_id = ${centerId} and o.status = 'paid' and o.expires_at <= now()
      and not exists (select 1 from center_unit_movements m where m.order_id = o.id and m.kind in ('expiry', 'closure'))
  `);
  return Number(row?.n ?? 0) > 0;
}

class NoStockError extends Error {}

/** Niveaux proposables dans le formulaire d'invitation : actifs, d'une fédération active. */
export async function listInviteLevels(): Promise<{ publicId: string; name: string; federation: string; tier: AccessTier }[]> {
  const rows = await db
    .select({ publicId: schema.levels.publicId, name: schema.levels.name, tier: schema.levels.tier, federation: schema.federations.name })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(and(eq(schema.levels.active, true), eq(schema.federations.active, true)))
    .orderBy(schema.federations.id, schema.levels.id);
  return rows.map((r) => ({ ...r, tier: r.tier as AccessTier }));
}
