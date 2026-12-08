import "server-only";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { audit } from "../audit";
import { ACCESS_DAYS } from "../config";
import { requireAdmin } from "./auth";

// Chaque fonction vérifie elle-même le rôle admin : aucune ne fait confiance à l'appelant.

export async function listReports(status: "open" | "accepted" | "rejected" = "open") {
  await requireAdmin();
  const rows = await db.execute<{
    public_id: string; kind: string; locale: string; comment: string; proposed_text: string; created_at: Date;
    question_public_id: string; question_status: string; stem_en: string | null; stem_locale: string | null; email: string;
  }>(sql`
    select r.public_id, r.kind, r.locale, r.comment, r.proposed_text, r.created_at,
           q.public_id as question_public_id, q.status as question_status, u.email,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = 'en' order by v.id limit 1) as stem_en,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = r.locale order by v.id limit 1) as stem_locale
    from reports r
    join questions q on q.id = r.question_id
    join users u on u.id = r.user_id
    where r.status = ${status}
    order by r.created_at desc
    limit 200
  `);
  return rows.map((r) => ({
    publicId: r.public_id, kind: r.kind, locale: r.locale, comment: r.comment, proposedText: r.proposed_text,
    createdAt: new Date(r.created_at), questionPublicId: r.question_public_id, questionStatus: r.question_status,
    stemEn: r.stem_en ?? "", stemLocale: r.stem_locale ?? "", email: r.email,
  }));
}

export async function resolveReport(reportPublicId: string, decision: "accepted" | "rejected") {
  const admin = await requireAdmin();
  await db.update(schema.reports).set({ status: decision }).where(eq(schema.reports.publicId, reportPublicId));
  await audit(admin.id, `report.${decision}`, reportPublicId);
}

export async function listQuestions(filter: { status?: string; domain?: string }) {
  await requireAdmin();
  const status = filter.status ? sql`and q.status = ${filter.status}` : sql``;
  const domain = filter.domain ? sql`and d.code = ${filter.domain}` : sql``;
  const rows = await db.execute<{
    public_id: string; status: string; code: string; safety: boolean; is_calc: boolean; is_mock: boolean; version: number; stem: string | null; reports: number;
  }>(sql`
    select q.public_id, q.status, d.code, q.safety, q.is_calc, q.is_mock, q.version,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = 'en' order by v.id limit 1) as stem,
           (select count(*)::int from reports r where r.question_id = q.id and r.status = 'open') as reports
    from questions q join domains d on d.id = q.domain_id
    where true ${status} ${domain}
    order by d.position, q.id
    limit 500
  `);
  return rows.map((r) => ({
    publicId: r.public_id, status: r.status, domain: r.code, safety: r.safety, isCalc: r.is_calc, isMock: r.is_mock,
    version: Number(r.version), stem: r.stem ?? "", openReports: Number(r.reports),
  }));
}

const QUESTION_STATUSES = ["draft", "reviewed", "validated", "retired"] as const;

export async function setQuestionStatus(questionPublicId: string, status: string) {
  const admin = await requireAdmin();
  if (!(QUESTION_STATUSES as readonly string[]).includes(status)) return;
  await db.update(schema.questions).set({ status }).where(eq(schema.questions.publicId, questionPublicId));
  await audit(admin.id, `question.status.${status}`, questionPublicId);
}

export async function getQuestionForEdit(questionPublicId: string) {
  await requireAdmin();
  const [q] = await db
    .select({ q: schema.questions, domain: schema.domains.code })
    .from(schema.questions)
    .innerJoin(schema.domains, eq(schema.domains.id, schema.questions.domainId))
    .where(eq(schema.questions.publicId, questionPublicId))
    .limit(1);
  if (!q) return null;
  const variants = await db.select().from(schema.questionVariants).where(eq(schema.questionVariants.questionId, q.q.id)).orderBy(asc(schema.questionVariants.id));
  const out = [];
  for (const v of variants) {
    const texts = await db.select().from(schema.questionTexts).where(eq(schema.questionTexts.variantId, v.id)).orderBy(asc(schema.questionTexts.locale));
    const choices = await db.select().from(schema.choices).where(eq(schema.choices.variantId, v.id)).orderBy(asc(schema.choices.position));
    const choiceTexts = await db
      .select({ choiceId: schema.choiceTexts.choiceId, locale: schema.choiceTexts.locale, text: schema.choiceTexts.text })
      .from(schema.choiceTexts)
      .innerJoin(schema.choices, eq(schema.choices.id, schema.choiceTexts.choiceId))
      .where(eq(schema.choices.variantId, v.id));
    out.push({
      units: v.units,
      locales: texts.map((t) => ({
        locale: t.locale,
        status: t.status,
        stem: t.stem,
        explanation: t.explanation,
        choices: choices.map((c) => ({
          publicId: c.publicId,
          correct: c.correct,
          text: choiceTexts.find((ct) => ct.choiceId === c.id && ct.locale === t.locale)?.text ?? "",
        })),
      })),
    });
  }
  return {
    publicId: q.q.publicId, status: q.q.status, domain: q.domain, version: q.q.version, safety: q.q.safety,
    isCalc: q.q.isCalc, isMock: q.q.isMock, sourceRef: q.q.sourceRef, variants: out,
  };
}

/** Modifie le texte d'une question dans une langue. Modifier l'anglais remet les traductions en brouillon. */
export async function saveQuestionText(input: {
  questionPublicId: string; units: string; locale: string; stem: string; explanation: string; choices: { publicId: string; text: string }[];
}) {
  const admin = await requireAdmin();
  const [q] = await db.select().from(schema.questions).where(eq(schema.questions.publicId, input.questionPublicId)).limit(1);
  if (!q) return;
  const [variant] = await db
    .select()
    .from(schema.questionVariants)
    .where(and(eq(schema.questionVariants.questionId, q.id), eq(schema.questionVariants.units, input.units)))
    .limit(1);
  if (!variant) return;
  await db.transaction(async (tx) => {
    await tx
      .update(schema.questionTexts)
      .set({ stem: input.stem, explanation: input.explanation, status: "published" })
      .where(and(eq(schema.questionTexts.variantId, variant.id), eq(schema.questionTexts.locale, input.locale)));
    for (const c of input.choices) {
      const [choice] = await tx
        .select()
        .from(schema.choices)
        .where(and(eq(schema.choices.publicId, c.publicId), eq(schema.choices.variantId, variant.id)))
        .limit(1);
      if (!choice) continue;
      await tx
        .update(schema.choiceTexts)
        .set({ text: c.text })
        .where(and(eq(schema.choiceTexts.choiceId, choice.id), eq(schema.choiceTexts.locale, input.locale)));
    }
    if (input.locale === "en") {
      await tx
        .update(schema.questionTexts)
        .set({ status: "draft" })
        .where(and(eq(schema.questionTexts.variantId, variant.id), ne(schema.questionTexts.locale, "en")));
      await tx.update(schema.questions).set({ version: q.version + 1 }).where(eq(schema.questions.id, q.id));
    }
  });
  await audit(admin.id, "question.text.saved", `${input.questionPublicId}:${input.locale}`);
}

export async function listFormats() {
  await requireAdmin();
  const levels = await db
    .select({
      levelPublicId: schema.levels.publicId, levelName: schema.levels.name, tier: schema.levels.tier, federation: schema.federations.name,
      formatId: schema.examFormats.id, durationMinutes: schema.examFormats.durationMinutes, passPercent: schema.examFormats.passPercent,
      source: schema.examFormats.source, isDemo: schema.examFormats.isDemo,
    })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .leftJoin(schema.examFormats, eq(schema.examFormats.levelId, schema.levels.id))
    .orderBy(asc(schema.federations.id), asc(schema.levels.id));
  const domains = await db.select().from(schema.domains).orderBy(asc(schema.domains.position));
  const parts = await db.select().from(schema.examFormatDomains);
  return {
    domains: domains.map((d) => d.code),
    levels: levels.map((l) => ({
      levelPublicId: l.levelPublicId, levelName: l.levelName, tier: l.tier, federation: l.federation,
      durationMinutes: l.durationMinutes, passPercent: l.passPercent, source: l.source ?? "", isDemo: l.isDemo ?? true,
      counts: Object.fromEntries(
        domains.map((d) => [d.code, parts.find((p) => p.formatId === l.formatId && p.domainId === d.id)?.questionCount ?? 0]),
      ) as Record<string, number>,
    })),
  };
}

export async function saveFormat(input: {
  levelPublicId: string; levelName: string; durationMinutes: number; passPercent: number; source: string; isDemo: boolean; counts: Record<string, number>;
}) {
  const admin = await requireAdmin();
  const [level] = await db.select().from(schema.levels).where(eq(schema.levels.publicId, input.levelPublicId)).limit(1);
  if (!level) return;
  const domains = await db.select().from(schema.domains);
  await db.transaction(async (tx) => {
    await tx.update(schema.levels).set({ name: input.levelName }).where(eq(schema.levels.id, level.id));
    const [format] = await tx
      .insert(schema.examFormats)
      .values({ levelId: level.id, durationMinutes: input.durationMinutes, passPercent: input.passPercent, source: input.source, isDemo: input.isDemo })
      .onConflictDoUpdate({
        target: schema.examFormats.levelId,
        set: { durationMinutes: input.durationMinutes, passPercent: input.passPercent, source: input.source, isDemo: input.isDemo, updatedAt: new Date() },
      })
      .returning();
    await tx.delete(schema.examFormatDomains).where(eq(schema.examFormatDomains.formatId, format.id));
    const rows = domains
      .map((d) => ({ formatId: format.id, domainId: d.id, questionCount: input.counts[d.code] ?? 0 }))
      .filter((r) => r.questionCount > 0);
    if (rows.length > 0) await tx.insert(schema.examFormatDomains).values(rows);
  });
  await audit(admin.id, "format.saved", input.levelPublicId);
}

export async function listUsers(search: string) {
  await requireAdmin();
  const like = `%${search.toLowerCase().replace(/[%_]/g, "")}%`;
  const rows = await db.execute<{
    public_id: string; email: string; role: string; blocked: boolean; created_at: Date; locale: string; tier: string | null; ends_at: Date | null; answered: number;
  }>(sql`
    select u.public_id, u.email, u.role, u.blocked, u.created_at, u.locale,
           e.tier, e.ends_at,
           (select count(*)::int from attempt_questions aq join attempts a on a.id = aq.attempt_id
             where a.user_id = u.id and aq.answered_at is not null) as answered
    from users u
    left join lateral (
      select tier, ends_at from entitlements where user_id = u.id and ends_at > now() order by ends_at desc limit 1
    ) e on true
    where u.email like ${like}
    order by u.created_at desc
    limit 200
  `);
  return rows.map((r) => ({
    publicId: r.public_id, email: r.email, role: r.role, blocked: r.blocked, createdAt: new Date(r.created_at), locale: r.locale,
    tier: r.tier, endsAt: r.ends_at ? new Date(r.ends_at) : null, answered: Number(r.answered),
  }));
}

export async function setUserBlocked(userPublicId: string, blocked: boolean) {
  const admin = await requireAdmin();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.publicId, userPublicId)).limit(1);
  if (!u || u.id === admin.id) return;
  await db.update(schema.users).set({ blocked }).where(eq(schema.users.id, u.id));
  if (blocked) await db.delete(schema.sessions).where(eq(schema.sessions.userId, u.id));
  await audit(admin.id, blocked ? "user.blocked" : "user.unblocked", userPublicId);
}

/** Accès offert ou prolongé à la main (geste commercial, testeur). */
export async function grantAccess(userPublicId: string, tier: "divemaster" | "instructor") {
  const admin = await requireAdmin();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.publicId, userPublicId)).limit(1);
  if (!u) return;
  const [existing] = await db
    .select()
    .from(schema.entitlements)
    .where(and(eq(schema.entitlements.userId, u.id), eq(schema.entitlements.tier, tier), sql`${schema.entitlements.endsAt} > now()`))
    .orderBy(desc(schema.entitlements.endsAt))
    .limit(1);
  const base = existing ? existing.endsAt : new Date();
  await db.insert(schema.entitlements).values({
    userId: u.id, tier, startsAt: new Date(), endsAt: new Date(base.getTime() + ACCESS_DAYS * 86_400_000),
  });
  await audit(admin.id, `user.grant.${tier}`, userPublicId);
}

export async function listSales() {
  await requireAdmin();
  const orders = await db.execute<{
    public_id: string; email: string; tier: string; kind: string; status: string; amount_cents: number | null; currency: string | null; created_at: Date;
  }>(sql`
    select o.public_id, u.email, o.tier, o.kind, o.status, o.amount_cents, o.currency, o.created_at
    from orders o join users u on u.id = o.user_id
    order by o.created_at desc limit 300
  `);
  const [totals] = await db.execute<{ users: number; buyers: number; paid: number; revenue: number }>(sql`
    select (select count(*)::int from users where blocked = false) as users,
           (select count(distinct user_id)::int from orders where status = 'paid') as buyers,
           (select count(*)::int from orders where status = 'paid') as paid,
           (select coalesce(sum(amount_cents), 0)::int from orders where status = 'paid') as revenue
  `);
  return {
    totals: { users: Number(totals.users), buyers: Number(totals.buyers), paid: Number(totals.paid), revenueCents: Number(totals.revenue) },
    orders: orders.map((o) => ({
      publicId: o.public_id, email: o.email, tier: o.tier, kind: o.kind, status: o.status,
      amountCents: o.amount_cents === null ? null : Number(o.amount_cents), currency: o.currency, createdAt: new Date(o.created_at),
    })),
  };
}

export async function listAudit() {
  await requireAdmin();
  const rows = await db
    .select({ action: schema.auditLog.action, target: schema.auditLog.target, createdAt: schema.auditLog.createdAt, email: schema.users.email })
    .from(schema.auditLog)
    .leftJoin(schema.users, eq(schema.users.id, schema.auditLog.actorUserId))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(200);
  return rows;
}
