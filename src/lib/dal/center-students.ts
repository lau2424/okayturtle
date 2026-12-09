import "server-only";
import { and, desc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { ACCESS_DAYS, appUrl } from "../config";
import { audit } from "../audit";
import { sendAccessExtendedEmail } from "../email";
import { effectiveStart, type AccessTier } from "../access-window";
import { getCenterStock, lockCenter, takeUnit } from "./center-stock";
import { openEntitlement } from "./entitlements";
import { getDashboardStats, type DashboardStats } from "./attempts";
import { getLevelSummary, listDomainsForLevel, type LevelSummary } from "./catalog";
import type { InvitationState } from "./center-invitations";
import { percent } from "../scoring";

// Élèves d'un centre, prolongation, et vue de l'élève sur ses centres (étape 4 de docs/21, règles 27 à 33).
// Aucune fonction de ce fichier ne lit la session : les actions passent l'identité du compte connecté.

const shareActive = (consentAt: Date | null, revokedAt: Date | null) => consentAt !== null && revokedAt === null;

export type CenterStudentRow = {
  userPublicId: string;
  email: string;
  since: Date; // première activation d'une invitation de ce centre
  sharing: boolean;
  offeredEndsAt: Date | null; // fin du dernier accès offert par ce centre
  offeredTier: AccessTier | null;
  offeredActive: boolean; // l'accès offert court encore
  unitsUsed: number; // unités de ce centre utilisées pour cet élève (activations et prolongations)
  extendable: boolean; // compte toujours actif (règle 27)
};

/** Élèves qui ont activé une invitation du centre (écran C7). Sans accord, rien sur leur progression (règle 32). */
export async function listCenterStudents(centerId: number): Promise<CenterStudentRow[]> {
  const rows = await db
    .select({
      userId: schema.users.id, publicId: schema.users.publicId, email: schema.users.email, blocked: schema.users.blocked,
      since: schema.centerStudents.createdAt, consentAt: schema.centerStudents.shareConsentAt, revokedAt: schema.centerStudents.shareRevokedAt,
    })
    .from(schema.centerStudents)
    .innerJoin(schema.users, eq(schema.users.id, schema.centerStudents.userId))
    .where(eq(schema.centerStudents.centerId, centerId))
    .orderBy(desc(schema.centerStudents.createdAt));
  if (rows.length === 0) return [];
  const now = Date.now();
  const ents = await db
    .select({ userId: schema.entitlements.userId, tier: schema.entitlements.tier, endsAt: schema.entitlements.endsAt })
    .from(schema.entitlements)
    .innerJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .where(and(eq(schema.centerOrders.centerId, centerId), inArray(schema.entitlements.userId, rows.map((r) => r.userId))))
    .orderBy(desc(schema.entitlements.endsAt));
  return rows.map((r) => {
    const mine = ents.filter((e) => e.userId === r.userId);
    return {
      userPublicId: r.publicId, email: r.email, since: r.since, sharing: shareActive(r.consentAt, r.revokedAt),
      offeredEndsAt: mine[0]?.endsAt ?? null, offeredTier: (mine[0]?.tier as AccessTier) ?? null, unitsUsed: mine.length, extendable: !r.blocked,
      offeredActive: !!mine[0] && mine[0].endsAt.getTime() > now,
    };
  });
}

export type ExtendResult = { ok: true; endsAt: Date } | { ok: false; reason: "not-found" | "not-approved" | "no-stock" };

/**
 * Prolongation par le centre (règles 27 et 28) : une unité du palier choisi, 30 jours calculés comme à l'activation,
 * e-mail d'information à l'élève. Sous verrou du centre, comme l'activation.
 */
export async function extendStudent(centerId: number, actorUserId: number, userPublicId: string, tier: AccessTier): Promise<ExtendResult> {
  const result = await db.transaction(async (tx): Promise<ExtendResult & { email?: string; locale?: string; centerName?: string }> => {
    const center = await lockCenter(tx, centerId);
    if (!center || center.status !== "approved") return { ok: false, reason: "not-approved" };
    const [student] = await tx
      .select({ id: schema.users.id, email: schema.users.email, locale: schema.users.locale, blocked: schema.users.blocked })
      .from(schema.centerStudents)
      .innerJoin(schema.users, eq(schema.users.id, schema.centerStudents.userId))
      .where(and(eq(schema.centerStudents.centerId, centerId), eq(schema.users.publicId, userPublicId)))
      .limit(1);
    if (!student || student.blocked) return { ok: false, reason: "not-found" };
    // Le disponible, pas seulement le stock : les unités réservées par des invitations en attente restent à elles (règle 8).
    if ((await getCenterStock(centerId, tx))[tier].available < 1) return { ok: false, reason: "no-stock" };
    const lotId = await takeUnit(tx, { centerId, tier, kind: "extension", userId: student.id, actorUserId, invitationId: null });
    if (lotId === null) return { ok: false, reason: "no-stock" };
    const ent = await openEntitlement(tx, { userId: student.id, tier, source: "center", centerOrderId: lotId });
    if (!ent) throw new Error("Droit non créé");
    return { ok: true, endsAt: ent.endsAt, email: student.email, locale: student.locale, centerName: center.name };
  });
  if (!result.ok) return result;
  await audit(actorUserId, "center.extend", `user:${userPublicId} tier:${tier}`);
  // L'e-mail part après la transaction ; un échec d'envoi n'annule pas la prolongation.
  try {
    await sendAccessExtendedEmail(result.email!, result.locale!, result.centerName!, tier, result.endsAt, `${appUrl()}/${result.locale}/dashboard`);
  } catch (e) {
    console.error("E-mail de prolongation non envoyé", e);
  }
  return { ok: true, endsAt: result.endsAt };
}

// ---------- Progression d'un élève (écran C8) ----------

export type StudentInvitationLine = { tier: AccessTier; state: InvitationState; sentAt: Date; activatedAt: Date | null };

type StudentBase = {
  email: string;
  since: Date;
  offeredEndsAt: Date | null;
  offeredActive: boolean;
  offeredTier: AccessTier | null;
  invitations: StudentInvitationLine[];
};

export type StudentProgress =
  | (StudentBase & { sharing: false })
  | (StudentBase & {
      sharing: true;
      level: LevelSummary | null; // niveau actuel de l'élève, qui peut avoir changé depuis l'invitation (règle 30)
      domains: { code: string; correct: number; total: number }[]; // domaines du niveau, dans l'ordre de l'examen
      readiness: DashboardStats["readiness"];
      exams: { finishedAt: Date; percent: number; passed: boolean | null }[];
      lastActivity: Date | null;
    });

/**
 * Fiche d'un élève vue par son centre. Le lien centre-élève est vérifié, et l'accord aussi, côté serveur à chaque lecture :
 * sans accord actif, aucune donnée de progression n'est lue ni renvoyée (règles 31 et 32, section Sécurité).
 */
export async function getStudentProgress(centerId: number, userPublicId: string): Promise<StudentProgress | null> {
  const [s] = await db
    .select({
      userId: schema.users.id, email: schema.users.email, levelId: schema.users.levelId, since: schema.centerStudents.createdAt,
      consentAt: schema.centerStudents.shareConsentAt, revokedAt: schema.centerStudents.shareRevokedAt,
    })
    .from(schema.centerStudents)
    .innerJoin(schema.users, eq(schema.users.id, schema.centerStudents.userId))
    .where(and(eq(schema.centerStudents.centerId, centerId), eq(schema.users.publicId, userPublicId)))
    .limit(1);
  if (!s) return null;

  const [offered] = await db
    .select({ tier: schema.entitlements.tier, endsAt: schema.entitlements.endsAt })
    .from(schema.entitlements)
    .innerJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .where(and(eq(schema.centerOrders.centerId, centerId), eq(schema.entitlements.userId, s.userId)))
    .orderBy(desc(schema.entitlements.endsAt))
    .limit(1);
  const invitations = await db
    .select({ tier: schema.centerInvitations.tier, status: schema.centerInvitations.status, expiresAt: schema.centerInvitations.expiresAt, sentAt: schema.centerInvitations.sentAt, activatedAt: schema.centerInvitations.activatedAt })
    .from(schema.centerInvitations)
    .where(and(eq(schema.centerInvitations.centerId, centerId), eq(schema.centerInvitations.userId, s.userId)))
    .orderBy(desc(schema.centerInvitations.sentAt));
  const now = Date.now();
  const base: StudentBase = {
    email: s.email, since: s.since, offeredEndsAt: offered?.endsAt ?? null, offeredTier: (offered?.tier as AccessTier) ?? null,
    offeredActive: !!offered && offered.endsAt.getTime() > Date.now(),
    invitations: invitations.map((i) => ({
      tier: i.tier as AccessTier, sentAt: i.sentAt, activatedAt: i.activatedAt,
      state: i.status === "pending" && i.expiresAt.getTime() <= now ? "expired" : (i.status as InvitationState),
    })),
  };
  if (!shareActive(s.consentAt, s.revokedAt)) return { ...base, sharing: false };

  const level = await getLevelSummary(s.levelId);
  const [stats, levelDomains, examRows, last] = await Promise.all([
    level ? getDashboardStats({ id: s.userId }, level.levelId) : null,
    level ? listDomainsForLevel(level.levelId) : [],
    level
      ? db
          .select({ finishedAt: schema.attempts.finishedAt, correct: schema.attempts.correctCount, size: schema.attempts.size, passPercent: schema.attempts.passPercent })
          .from(schema.attempts)
          .where(and(eq(schema.attempts.userId, s.userId), eq(schema.attempts.levelId, level.levelId), eq(schema.attempts.kind, "exam"), isNotNull(schema.attempts.finishedAt)))
          .orderBy(desc(schema.attempts.finishedAt))
          .limit(10)
      : [],
    db.execute<{ at: Date | null }>(sql`
      select max(coalesce(aq.answered_at, a.started_at)) as at
      from attempts a left join attempt_questions aq on aq.attempt_id = a.id
      where a.user_id = ${s.userId}
    `),
  ]);
  const domains = levelDomains.map((d) => {
    const x = stats?.byDomain.find((b) => b.code === d.code);
    return { code: d.code, correct: x?.correct ?? 0, total: x?.total ?? 0 };
  });
  const exams = examRows.map((e) => {
    const pct = percent(e.correct ?? 0, e.size);
    return { finishedAt: e.finishedAt!, percent: pct, passed: e.passPercent !== null ? pct >= e.passPercent : null };
  });
  const at = last[0]?.at;
  return { ...base, sharing: true, level, domains, readiness: stats?.readiness ?? null, exams, lastActivity: at ? new Date(at) : null };
}

// ---------- Côté élève ----------

export type AccessPeriod = {
  tier: AccessTier;
  startsAt: Date; // début effectif : un accès offert pendant un autre peut commencer plus tard
  endsAt: Date;
  upcoming: boolean;
  centerName: string | null; // « Offert par »
};

/** Accès en cours et à venir (écran E7), triés par début effectif. */
export async function listMyAccessPeriods(userId: number): Promise<AccessPeriod[]> {
  const now = new Date();
  const rows = await db
    .select({
      tier: schema.entitlements.tier, startsAt: schema.entitlements.startsAt, endsAt: schema.entitlements.endsAt, centerName: schema.diveCenters.name,
    })
    .from(schema.entitlements)
    .leftJoin(schema.centerOrders, eq(schema.centerOrders.id, schema.entitlements.centerOrderId))
    .leftJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerOrders.centerId))
    .where(and(eq(schema.entitlements.userId, userId), gt(schema.entitlements.endsAt, now)));
  return rows
    .map((r) => {
      const startsAt = effectiveStart(r.startsAt, r.endsAt, ACCESS_DAYS);
      return { tier: r.tier as AccessTier, startsAt, endsAt: r.endsAt, upcoming: startsAt > now, centerName: r.centerName };
    })
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.endsAt.getTime() - b.endsAt.getTime());
}

export type MyCenterLink = { centerPublicId: string; name: string; sharing: boolean };

/** Centres qui ont offert un accès à l'élève, avec l'accord de partage de chacun (règle 29). */
export async function listMyCenters(userId: number): Promise<MyCenterLink[]> {
  const rows = await db
    .select({
      publicId: schema.diveCenters.publicId, name: schema.diveCenters.name,
      consentAt: schema.centerStudents.shareConsentAt, revokedAt: schema.centerStudents.shareRevokedAt,
    })
    .from(schema.centerStudents)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerStudents.centerId))
    .where(eq(schema.centerStudents.userId, userId))
    .orderBy(schema.centerStudents.createdAt);
  return rows.map((r) => ({ centerPublicId: r.publicId, name: r.name, sharing: shareActive(r.consentAt, r.revokedAt) }));
}

/** Donne ou retire l'accord de partage avec un centre. Le retrait prend effet tout de suite (règle 31). */
export async function setShareConsent(userId: number, centerPublicId: string, share: boolean): Promise<boolean> {
  const [center] = await db.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.publicId, centerPublicId)).limit(1);
  if (!center) return false;
  const where = and(eq(schema.centerStudents.centerId, center.id), eq(schema.centerStudents.userId, userId));
  const updated = share
    ? await db.update(schema.centerStudents).set({ shareConsentAt: new Date(), shareRevokedAt: null }).where(where).returning({ c: schema.centerStudents.centerId })
    : await db
        .update(schema.centerStudents)
        .set({ shareRevokedAt: new Date() })
        .where(and(where, isNull(schema.centerStudents.shareRevokedAt), sql`${schema.centerStudents.shareConsentAt} is not null`))
        .returning({ c: schema.centerStudents.centerId });
  if (updated.length > 0) await audit(userId, share ? "center.share.on" : "center.share.off", `center:${centerPublicId}`);
  return true;
}
