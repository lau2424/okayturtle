import "server-only";
import { notifyAccessActivated } from "./lifecycle-emails";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { audit } from "../audit";
import { requireAdmin } from "./auth";
import { openEntitlement } from "./entitlements";
import { suspendCentersOfBlockedUser } from "./center-decisions";

// Chaque fonction vérifie elle-même le rôle admin : aucune ne fait confiance à l'appelant.

export async function listReports(status: "open" | "accepted" | "rejected" = "open") {
  await requireAdmin();
  const rows = await db.execute<{
    public_id: string; kind: string; locale: string; comment: string; proposed_text: string; created_at: Date; variant_id: number | null;
    question_public_id: string; question_status: string; stem_en: string | null; stem_locale: string | null; email: string;
  }>(sql`
    select r.public_id, r.kind, r.locale, r.comment, r.proposed_text, r.created_at, r.variant_id,
           q.public_id as question_public_id, q.status as question_status, u.email,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = 'en' and (r.variant_id is null or v.id = r.variant_id) order by v.id limit 1) as stem_en,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = r.locale and (r.variant_id is null or v.id = r.variant_id) order by v.id limit 1) as stem_locale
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
    // Applicable en un clic : correction de traduction avec un texte, sur une variante connue.
    canApply: r.kind === "translation" && r.locale !== "en" && r.proposed_text.trim() !== "" && r.variant_id !== null && r.stem_locale !== null,
  }));
}

export async function resolveReport(reportPublicId: string, decision: "accepted" | "rejected") {
  const admin = await requireAdmin();
  await db.update(schema.reports).set({ status: decision }).where(eq(schema.reports.publicId, reportPublicId));
  await audit(admin.id, `report.${decision}`, reportPublicId);
}

/**
 * Remplace l'énoncé traduit par le texte proposé par le candidat, puis clôt le signalement.
 * Seul l'énoncé est concerné : propositions et explication se corrigent sur la fiche de la question.
 */
export async function applyReportProposal(reportPublicId: string) {
  const admin = await requireAdmin();
  const [r] = await db.select().from(schema.reports).where(and(eq(schema.reports.publicId, reportPublicId), eq(schema.reports.status, "open"))).limit(1);
  if (!r || r.kind !== "translation" || r.locale === "en" || !r.variantId || !r.proposedText.trim()) return;
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(schema.questionTexts)
      .set({ stem: r.proposedText.trim().slice(0, 2000), status: "published" })
      .where(and(eq(schema.questionTexts.variantId, r.variantId!), eq(schema.questionTexts.locale, r.locale)))
      .returning({ variantId: schema.questionTexts.variantId });
    if (updated.length > 0) await tx.update(schema.reports).set({ status: "accepted" }).where(eq(schema.reports.id, r.id));
  });
  await audit(admin.id, "report.applied", reportPublicId);
}

export const QUESTIONS_PAGE_SIZE = 100;

/** Liste paginée des questions, avec le total réel pour les filtres donnés. */
export async function listQuestions(filter: { status?: string; domain?: string; search?: string; page?: number }) {
  await requireAdmin();
  const status = filter.status ? sql`and q.status = ${filter.status}` : sql``;
  const domain = filter.domain ? sql`and d.code = ${filter.domain}` : sql``;
  // Recherche dans l'énoncé (toutes langues), la clé d'import et la famille.
  const term = filter.search ? `%${filter.search.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
  const search = term
    ? sql`and (q.import_key ilike ${term} or q.family ilike ${term} or exists (
        select 1 from question_texts t join question_variants v on v.id = t.variant_id where v.question_id = q.id and t.stem ilike ${term}))`
    : sql``;
  const page = Math.max(1, Math.floor(filter.page ?? 1));
  const [{ total }] = await db.execute<{ total: number }>(sql`
    select count(*)::int as total from questions q join domains d on d.id = q.domain_id where true ${status} ${domain} ${search}
  `);
  const rows = await db.execute<{
    public_id: string; status: string; code: string; safety: boolean; is_calc: boolean; is_mock: boolean; version: number;
    stem: string | null; reports: number; import_key: string | null; family: string | null;
  }>(sql`
    select q.public_id, q.status, d.code, q.safety, q.is_calc, q.is_mock, q.version, q.import_key, q.family,
           (select t.stem from question_texts t join question_variants v on v.id = t.variant_id
             where v.question_id = q.id and t.locale = 'en' order by v.id limit 1) as stem,
           (select count(*)::int from reports r where r.question_id = q.id and r.status = 'open') as reports
    from questions q join domains d on d.id = q.domain_id
    where true ${status} ${domain} ${search}
    order by d.position, coalesce(q.family, q.import_key, q.id::text), q.id
    limit ${QUESTIONS_PAGE_SIZE} offset ${(page - 1) * QUESTIONS_PAGE_SIZE}
  `);
  return {
    total: Number(total),
    page,
    pages: Math.max(1, Math.ceil(Number(total) / QUESTIONS_PAGE_SIZE)),
    questions: rows.map((r) => ({
      publicId: r.public_id, status: r.status, domain: r.code, safety: r.safety, isCalc: r.is_calc, isMock: r.is_mock,
      version: Number(r.version), stem: r.stem ?? "", openReports: Number(r.reports), key: r.import_key ?? "", family: r.family ?? r.import_key ?? "",
    })),
  };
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
  const domains = await db.select().from(schema.domains).orderBy(asc(schema.domains.position));
  const levels = await db
    .select({ publicId: schema.levels.publicId, name: schema.levels.name, tier: schema.levels.tier, federation: schema.federations.name, id: schema.levels.id })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .orderBy(asc(schema.federations.id), asc(schema.levels.id));
  const scopes = await db.select().from(schema.questionScopes).where(eq(schema.questionScopes.questionId, q.q.id));
  return {
    publicId: q.q.publicId, status: q.q.status, domain: q.domain, version: q.q.version, safety: q.q.safety,
    isCalc: q.q.isCalc, isMock: q.q.isMock, sourceRef: q.q.sourceRef, difficulty: q.q.difficulty, variants: out,
    domains: domains.map((d) => d.code),
    levels: levels.map((l) => ({ publicId: l.publicId, name: l.name, tier: l.tier, federation: l.federation, checked: scopes.some((sc) => sc.levelId === l.id) })),
  };
}

/** Réglages d'une question : domaine, marques, source et niveaux où elle est servie. */
export async function saveQuestionMeta(input: {
  questionPublicId: string; domain: string; safety: boolean; isCalc: boolean; difficulty: number; sourceRef: string; levelPublicIds: string[];
}) {
  const admin = await requireAdmin();
  const [q] = await db.select().from(schema.questions).where(eq(schema.questions.publicId, input.questionPublicId)).limit(1);
  const [domain] = await db.select().from(schema.domains).where(eq(schema.domains.code, input.domain)).limit(1);
  if (!q || !domain) return;
  const levels = input.levelPublicIds.length
    ? await db.select({ id: schema.levels.id }).from(schema.levels).where(inArray(schema.levels.publicId, input.levelPublicIds))
    : [];
  await db.transaction(async (tx) => {
    await tx
      .update(schema.questions)
      .set({ domainId: domain.id, safety: input.safety, isCalc: input.isCalc, difficulty: input.difficulty, sourceRef: input.sourceRef })
      .where(eq(schema.questions.id, q.id));
    await tx.delete(schema.questionScopes).where(eq(schema.questionScopes.questionId, q.id));
    if (levels.length > 0) await tx.insert(schema.questionScopes).values(levels.map((l) => ({ questionId: q.id, levelId: l.id })));
  });
  await audit(admin.id, "question.meta.saved", input.questionPublicId);
}

/**
 * Change la bonne réponse d'une variante. La question repasse en brouillon : elle doit être revalidée.
 * Les réponses déjà données à cette variante sont recorrigées, et les scores des séances terminées recalculés.
 */
export async function setCorrectChoice(questionPublicId: string, choicePublicId: string) {
  const admin = await requireAdmin();
  const [row] = await db
    .select({ choiceId: schema.choices.id, alreadyCorrect: schema.choices.correct, variantId: schema.choices.variantId, questionId: schema.questions.id, version: schema.questions.version })
    .from(schema.choices)
    .innerJoin(schema.questionVariants, eq(schema.questionVariants.id, schema.choices.variantId))
    .innerJoin(schema.questions, eq(schema.questions.id, schema.questionVariants.questionId))
    .where(and(eq(schema.choices.publicId, choicePublicId), eq(schema.questions.publicId, questionPublicId)))
    .limit(1);
  // Même réponse qu'avant : rien ne change, la question ne repasse pas en brouillon pour rien.
  if (!row || row.alreadyCorrect) return;
  await db.transaction(async (tx) => {
    await tx.update(schema.choices).set({ correct: false }).where(eq(schema.choices.variantId, row.variantId));
    await tx.update(schema.choices).set({ correct: true }).where(eq(schema.choices.id, row.choiceId));
    await tx.update(schema.questions).set({ status: "draft", version: row.version + 1 }).where(eq(schema.questions.id, row.questionId));
    // Les réponses déjà corrigées suivent la nouvelle bonne réponse : sans cela la page de résultat montrerait
    // la réponse du candidat comme bonne avec le verdict « incorrect », et ses scores resteraient faux.
    await tx.execute(sql`
      update attempt_questions set is_correct = (answer_choice_id = ${row.choiceId})
      where variant_id = ${row.variantId} and is_correct is not null and answer_choice_id is not null
    `);
    await tx.execute(sql`
      update attempts a
      set correct_count = (select count(*) from attempt_questions aq join questions q on q.id = aq.question_id
                           where aq.attempt_id = a.id and aq.is_correct = true and q.status <> 'retired')
      where a.finished_at is not null
        and exists (select 1 from attempt_questions aq where aq.attempt_id = a.id and aq.variant_id = ${row.variantId})
    `);
  });
  await audit(admin.id, "question.correct.changed", questionPublicId);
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

/** Compte supprimé par son titulaire : adresse remplacée par « deleted-<id>@invalid » (deleteAccountAction). */
export function isDeletedAccount(email: string): boolean {
  return email.startsWith("deleted-") && email.endsWith("@invalid");
}

export async function listUsers(search: string) {
  await requireAdmin();
  const like = `%${search.toLowerCase().replace(/[%_]/g, "")}%`;
  const rows = await db.execute<{
    public_id: string; email: string; role: string; blocked: boolean; created_at: Date; locale: string; tier: string | null; ends_at: Date | null; answered: number;
    first_name: string | null; age_range: string | null; country: string | null; exam_month: string | null; training_center: string | null;
    referral: string | null; dive_count: string | null; goal: string | null; marketing_opt_in_at: Date | null;
  }>(sql`
    select u.public_id, u.email, u.role, u.blocked, u.created_at, u.locale,
           u.first_name, u.age_range, u.country, u.exam_month, u.training_center, u.referral, u.dive_count, u.goal, u.marketing_opt_in_at,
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
    publicId: r.public_id, email: r.email, deleted: isDeletedAccount(r.email), role: r.role, blocked: r.blocked, createdAt: new Date(r.created_at), locale: r.locale,
    tier: r.tier, endsAt: r.ends_at ? new Date(r.ends_at) : null, answered: Number(r.answered),
    firstName: r.first_name, ageRange: r.age_range, country: r.country, examMonth: r.exam_month, trainingCenter: r.training_center,
    referral: r.referral, diveCount: r.dive_count, goal: r.goal, marketing: r.marketing_opt_in_at !== null,
  }));
}

export async function setUserBlocked(userPublicId: string, blocked: boolean) {
  const admin = await requireAdmin();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.publicId, userPublicId)).limit(1);
  // Un compte supprimé reste bloqué pour toujours : sa ligne ne sert plus qu'aux commandes et aux statistiques.
  if (!u || u.id === admin.id || isDeletedAccount(u.email)) return;
  await db.update(schema.users).set({ blocked }).where(eq(schema.users.id, u.id));
  if (blocked) {
    await db.delete(schema.sessions).where(eq(schema.sessions.userId, u.id));
    // Un gérant bloqué ne peut plus agir pour son centre : le centre est suspendu (règle 41 de docs/21).
    await suspendCentersOfBlockedUser(u.id);
  }
  await audit(admin.id, blocked ? "user.blocked" : "user.unblocked", userPublicId);
}

/** Accès offert ou prolongé à la main (geste commercial, testeur). */
export async function grantAccess(userPublicId: string, tier: "divemaster" | "instructor") {
  const admin = await requireAdmin();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.publicId, userPublicId)).limit(1);
  if (!u || isDeletedAccount(u.email)) return;
  // Même calcul que pour un achat : les jours s'ajoutent à la fin de l'accès qui couvre déjà ce palier.
  const opened = await db.transaction((tx) => openEntitlement(tx, { userId: u.id, tier, source: "admin" }));
  await audit(admin.id, `user.grant.${tier}`, userPublicId);
  if (opened) await notifyAccessActivated(u.id, { tier, endsAt: opened.endsAt });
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
    select (select count(*)::int from users where blocked = false and verified_at is not null) as users,
           -- Même périmètre que « users » : sans cela un acheteur qui a supprimé son compte fausse la conversion.
           (select count(distinct o.user_id)::int from orders o join users u on u.id = o.user_id
             where o.status = 'paid' and u.blocked = false and u.verified_at is not null) as buyers,
           (select count(*)::int from orders where status = 'paid') as paid,
           (select coalesce(sum(amount_cents), 0)::int from orders where status = 'paid') as revenue
  `);
  // Lots des centres : montant payé, taxe comprise, comme pour les candidats.
  const packs = await db.execute<{
    public_id: string; center: string; tier: string; pack_size: number; status: string; amount_cents: number | null; created_at: Date; used: number;
  }>(sql`
    select o.public_id, c.name as center, o.tier, o.pack_size, o.status, o.amount_cents, o.created_at, o.units_used as used
    from center_orders o join dive_centers c on c.id = o.center_id
    where o.status <> 'pending'
    order by o.created_at desc limit 300
  `);
  const [packTotals] = await db.execute<{ paid: number; revenue: number }>(sql`
    -- Lots payés, hors unités offertes par l'admin (montant nul), remboursements partiels déduits.
    select count(*)::int as paid, coalesce(sum(amount_cents - amount_refunded_cents), 0)::int as revenue
    from center_orders where status = 'paid' and amount_cents > 0
  `);
  return {
    packs: packs.map((p) => ({
      publicId: p.public_id, center: p.center, tier: p.tier, packSize: Number(p.pack_size), status: p.status, used: Number(p.used),
      amountCents: p.amount_cents === null ? null : Number(p.amount_cents), createdAt: new Date(p.created_at),
    })),
    packTotals: { paid: Number(packTotals.paid), revenueCents: Number(packTotals.revenue) },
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
