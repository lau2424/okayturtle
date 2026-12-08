import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import type { CurrentUser } from "./auth";
import { covers, freeRemaining, getAccess } from "./access";
import { getLevelSummary } from "./catalog";
import { percent } from "../scoring";

export type AttemptKind = "practice" | "mistakes" | "exam";

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Picked = { question_id: number; variant_id: number };

async function pickQuestions(opts: {
  userId: number;
  levelId: number;
  units: string;
  domainId?: number | null;
  limit: number;
  mistakesOnly?: boolean;
}): Promise<Picked[]> {
  const domainFilter = opts.domainId ? sql`and q.domain_id = ${opts.domainId}` : sql``;
  const mistakesFilter = opts.mistakesOnly
    ? sql`and (
        select aq.is_correct from attempt_questions aq
        join attempts a on a.id = aq.attempt_id
        where a.user_id = ${opts.userId} and aq.question_id = q.id and aq.answered_at is not null
        order by aq.answered_at desc limit 1
      ) = false`
    : sql``;
  const rows = await db.execute<Picked>(sql`
    select q.id as question_id, v.id as variant_id
    from questions q
    join question_scopes s on s.question_id = q.id and s.level_id = ${opts.levelId}
    join question_variants v on v.question_id = q.id and v.units in ('any', ${opts.units})
    where q.status = 'validated'
      and exists (
        select 1 from question_texts t
        where t.variant_id = v.id and t.locale = 'en' and t.status = 'published'
      )
      ${domainFilter}
      ${mistakesFilter}
    order by (
      select count(*) from attempt_questions aq
      join attempts a on a.id = aq.attempt_id
      where a.user_id = ${opts.userId} and aq.question_id = q.id
    ) asc, random()
    limit ${opts.limit}
  `);
  return rows.map((r) => ({ question_id: Number(r.question_id), variant_id: Number(r.variant_id) }));
}

async function insertAttemptQuestions(attemptId: number, picked: Picked[]): Promise<void> {
  const variantIds = picked.map((p) => p.variant_id);
  const allChoices = await db
    .select({ id: schema.choices.id, variantId: schema.choices.variantId })
    .from(schema.choices)
    .where(inArray(schema.choices.variantId, variantIds));
  await db.insert(schema.attemptQuestions).values(
    picked.map((p, i) => ({
      attemptId,
      position: i + 1,
      questionId: p.question_id,
      variantId: p.variant_id,
      choiceOrder: shuffle(allChoices.filter((c) => c.variantId === p.variant_id).map((c) => c.id)),
    })),
  );
}

/** Détection simple d'aspiration : trop de séances créées en une heure. */
async function creationAllowed(user: CurrentUser): Promise<boolean> {
  const ok = await rateLimit(`attempt:create:${user.id}`, 30, 3600);
  if (!ok) await audit(user.id, "scrape.suspect", "trop de séances créées en une heure");
  return ok;
}

export type StartResult =
  | { ok: true; publicId: string }
  | { ok: false; reason: "no-level" | "quota" | "empty" | "limited" | "locked" | "unavailable" };

export async function startPractice(
  user: CurrentUser,
  input: { size: number; domainCode: string | null; mistakes: boolean; locale: string },
): Promise<StartResult> {
  const level = await getLevelSummary(user.levelId);
  if (!level) return { ok: false, reason: "no-level" };
  if (!(await creationAllowed(user))) return { ok: false, reason: "limited" };

  const access = await getAccess(user.id);
  let limit = input.size;
  if (!covers(access, level.tier)) {
    const remaining = await freeRemaining(user.id);
    if (remaining <= 0) return { ok: false, reason: "quota" };
    limit = Math.min(limit, remaining);
  }

  let domainId: number | null = null;
  if (input.domainCode) {
    const [d] = await db.select().from(schema.domains).where(eq(schema.domains.code, input.domainCode)).limit(1);
    if (!d) return { ok: false, reason: "empty" };
    domainId = d.id;
  }

  const picked = await pickQuestions({
    userId: user.id,
    levelId: level.levelId,
    units: user.units,
    domainId,
    limit,
    mistakesOnly: input.mistakes,
  });
  if (picked.length === 0) return { ok: false, reason: "empty" };

  const [attempt] = await db
    .insert(schema.attempts)
    .values({
      publicId: newPublicId(),
      userId: user.id,
      levelId: level.levelId,
      kind: input.mistakes ? "mistakes" : "practice",
      domainId,
      locale: input.locale,
      units: user.units,
      size: picked.length,
    })
    .returning();
  await insertAttemptQuestions(attempt.id, picked);
  return { ok: true, publicId: attempt.publicId };
}

export async function startExam(user: CurrentUser, locale: string): Promise<StartResult> {
  const level = await getLevelSummary(user.levelId);
  if (!level) return { ok: false, reason: "no-level" };
  const access = await getAccess(user.id);
  if (!covers(access, level.tier)) return { ok: false, reason: "locked" };
  if (!(await creationAllowed(user))) return { ok: false, reason: "limited" };

  const [format] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, level.levelId)).limit(1);
  if (!format) return { ok: false, reason: "unavailable" };
  const parts = await db
    .select()
    .from(schema.examFormatDomains)
    .where(eq(schema.examFormatDomains.formatId, format.id));
  if (parts.length === 0) return { ok: false, reason: "unavailable" };

  let picked: Picked[] = [];
  for (const part of parts) {
    const rows = await pickQuestions({
      userId: user.id,
      levelId: level.levelId,
      units: user.units,
      domainId: part.domainId,
      limit: part.questionCount,
    });
    // Règle métier : pas assez de questions validées dans un domaine, pas d'examen blanc.
    if (rows.length < part.questionCount) return { ok: false, reason: "unavailable" };
    picked = picked.concat(rows);
  }
  picked = shuffle(picked);

  const [attempt] = await db
    .insert(schema.attempts)
    .values({
      publicId: newPublicId(),
      userId: user.id,
      levelId: level.levelId,
      kind: "exam",
      locale,
      units: user.units,
      size: picked.length,
      passPercent: format.passPercent,
      deadlineAt: new Date(Date.now() + format.durationMinutes * 60_000),
    })
    .returning();
  await insertAttemptQuestions(attempt.id, picked);
  return { ok: true, publicId: attempt.publicId };
}

/** Charge une tentative en vérifiant qu'elle appartient à l'utilisateur. */
async function ownAttempt(user: CurrentUser, attemptPublicId: string) {
  const [attempt] = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.publicId, attemptPublicId), eq(schema.attempts.userId, user.id)))
    .limit(1);
  return attempt ?? null;
}

/** Clôture : calcule la correction côté serveur. Les questions retirées sont neutralisées. */
async function finalize(attemptId: number): Promise<void> {
  await db.execute(sql`
    update attempt_questions aq
    set is_correct = coalesce((select c.correct from choices c where c.id = aq.answer_choice_id), false)
    where aq.attempt_id = ${attemptId}
  `);
  await db.execute(sql`
    update attempts a
    set finished_at = coalesce(a.finished_at, least(now(), coalesce(a.deadline_at, now()))),
        correct_count = (
          select count(*) from attempt_questions aq
          join questions q on q.id = aq.question_id
          where aq.attempt_id = a.id and aq.is_correct = true and q.status <> 'retired'
        )
    where a.id = ${attemptId} and a.finished_at is null
  `);
}

/** Ferme un examen dont l'échéance serveur est passée. */
async function closeIfExpired(attempt: typeof schema.attempts.$inferSelect) {
  if (!attempt.finishedAt && attempt.deadlineAt && attempt.deadlineAt.getTime() <= Date.now()) {
    await finalize(attempt.id);
    return true;
  }
  return false;
}

type Texts = {
  stem: string;
  explanation: string;
  usedLocale: string;
  choices: Map<number, string>;
};

async function loadTexts(variantId: number, locale: string): Promise<Texts | null> {
  const rows = await db
    .select()
    .from(schema.questionTexts)
    .where(
      and(
        eq(schema.questionTexts.variantId, variantId),
        inArray(schema.questionTexts.locale, [locale, "en"]),
        eq(schema.questionTexts.status, "published"),
      ),
    );
  const text = rows.find((r) => r.locale === locale) ?? rows.find((r) => r.locale === "en");
  if (!text) return null;
  const choiceRows = await db
    .select({ id: schema.choices.id, locale: schema.choiceTexts.locale, text: schema.choiceTexts.text })
    .from(schema.choices)
    .innerJoin(schema.choiceTexts, eq(schema.choiceTexts.choiceId, schema.choices.id))
    .where(and(eq(schema.choices.variantId, variantId), inArray(schema.choiceTexts.locale, [text.locale, "en"])));
  const choices = new Map<number, string>();
  for (const r of choiceRows) if (r.locale === "en") choices.set(r.id, r.text);
  for (const r of choiceRows) if (r.locale === text.locale) choices.set(r.id, r.text);
  return { stem: text.stem, explanation: text.explanation, usedLocale: text.locale, choices };
}

async function choicePublicIds(variantId: number): Promise<Map<number, { publicId: string; correct: boolean }>> {
  const rows = await db
    .select({ id: schema.choices.id, publicId: schema.choices.publicId, correct: schema.choices.correct })
    .from(schema.choices)
    .where(eq(schema.choices.variantId, variantId));
  return new Map(rows.map((r) => [r.id, { publicId: r.publicId, correct: r.correct }]));
}

export type QuestionView = {
  attemptId: string;
  kind: AttemptKind;
  position: number;
  total: number;
  finished: boolean;
  deadlineAt: string | null;
  questionId: string;
  isMock: boolean;
  stem: string;
  choices: { id: string; text: string }[];
  translationState: "reference" | "machine" | "fallback";
  selectedId: string | null;
  answeredCount: number;
  // Présent uniquement en entraînement, après la réponse.
  correction: { correct: boolean; correctId: string; explanation: string } | null;
};

/**
 * Vue d'une question. Ne contient jamais la bonne réponse ni l'explication
 * tant que le candidat n'a pas répondu (entraînement) ou terminé (examen).
 */
export async function getQuestionView(
  user: CurrentUser,
  attemptPublicId: string,
  position: number | null,
  locale: string,
): Promise<QuestionView | { finished: true } | null> {
  const attempt = await ownAttempt(user, attemptPublicId);
  if (!attempt) return null;
  if (attempt.finishedAt || (await closeIfExpired(attempt))) return { finished: true };

  const rows = await db
    .select()
    .from(schema.attemptQuestions)
    .where(eq(schema.attemptQuestions.attemptId, attempt.id))
    .orderBy(asc(schema.attemptQuestions.position));
  if (rows.length === 0) return null;
  const answeredCount = rows.filter((r) => r.answerChoiceId !== null).length;

  let row;
  if (attempt.kind === "exam") {
    const wanted = position ?? (rows.find((r) => r.answerChoiceId === null)?.position ?? 1);
    row = rows.find((r) => r.position === wanted) ?? rows[0];
  } else {
    // Entraînement : la position demandée n'est honorée que pour une question déjà corrigée,
    // sinon on sert la première question sans réponse.
    const firstOpen = rows.find((r) => r.answerChoiceId === null);
    const asked = position ? rows.find((r) => r.position === position) : undefined;
    row = asked && asked.answerChoiceId !== null ? asked : (firstOpen ?? rows[rows.length - 1]);
  }

  const [question] = await db.select().from(schema.questions).where(eq(schema.questions.id, row.questionId)).limit(1);
  const texts = await loadTexts(row.variantId, locale);
  if (!question || !texts) return null;
  const ids = await choicePublicIds(row.variantId);

  const toChoices = (map: Map<number, string>) =>
    row.choiceOrder.map((id) => ({ id: ids.get(id)?.publicId ?? "", text: map.get(id) ?? "" }));

  let correction: QuestionView["correction"] = null;
  if (attempt.kind !== "exam" && row.answerChoiceId !== null) {
    const correctEntry = [...ids.entries()].find(([, v]) => v.correct);
    correction = {
      correct: row.isCorrect === true,
      correctId: correctEntry?.[1].publicId ?? "",
      explanation: texts.explanation,
    };
  }

  return {
    attemptId: attempt.publicId,
    kind: attempt.kind as AttemptKind,
    position: row.position,
    total: rows.length,
    finished: false,
    deadlineAt: attempt.deadlineAt ? attempt.deadlineAt.toISOString() : null,
    questionId: question.publicId,
    isMock: question.isMock,
    stem: texts.stem,
    choices: toChoices(texts.choices),
    translationState: locale === "en" ? "reference" : texts.usedLocale === locale ? "machine" : "fallback",
    selectedId: row.answerChoiceId ? (ids.get(row.answerChoiceId)?.publicId ?? null) : null,
    answeredCount,
    correction,
  };
}

export type AnswerResult =
  | { ok: true; done: boolean; correction: { correct: boolean; correctId: string; explanation: string } | null }
  | { ok: false; reason: "not-found" | "closed" | "invalid" | "limited" };

/** Enregistre une réponse. La correction n'est renvoyée qu'en entraînement, après enregistrement. */
export async function submitAnswer(
  user: CurrentUser,
  input: { attemptPublicId: string; position: number; choicePublicId: string; locale: string },
): Promise<AnswerResult> {
  if (!(await rateLimit(`answer:${user.id}`, 120, 60))) return { ok: false, reason: "limited" };
  const attempt = await ownAttempt(user, input.attemptPublicId);
  if (!attempt) return { ok: false, reason: "not-found" };
  if (attempt.finishedAt || (await closeIfExpired(attempt))) return { ok: false, reason: "closed" };

  const [row] = await db
    .select()
    .from(schema.attemptQuestions)
    .where(and(eq(schema.attemptQuestions.attemptId, attempt.id), eq(schema.attemptQuestions.position, input.position)))
    .limit(1);
  if (!row) return { ok: false, reason: "invalid" };

  const [choice] = await db
    .select()
    .from(schema.choices)
    .where(and(eq(schema.choices.publicId, input.choicePublicId), eq(schema.choices.variantId, row.variantId)))
    .limit(1);
  if (!choice) return { ok: false, reason: "invalid" };

  if (attempt.kind === "exam") {
    // Réponse modifiable jusqu'à la fin, aucune correction renvoyée.
    await db
      .update(schema.attemptQuestions)
      .set({ answerChoiceId: choice.id, answeredAt: new Date() })
      .where(eq(schema.attemptQuestions.id, row.id));
    return { ok: true, done: false, correction: null };
  }

  // Entraînement : une seule réponse par question (protège aussi du double envoi).
  const updated = await db
    .update(schema.attemptQuestions)
    .set({ answerChoiceId: choice.id, isCorrect: choice.correct, answeredAt: new Date() })
    .where(and(eq(schema.attemptQuestions.id, row.id), isNull(schema.attemptQuestions.answerChoiceId)))
    .returning({ id: schema.attemptQuestions.id });

  const [stored] = await db.select().from(schema.attemptQuestions).where(eq(schema.attemptQuestions.id, row.id)).limit(1);
  const [correct] = await db
    .select({ publicId: schema.choices.publicId })
    .from(schema.choices)
    .where(and(eq(schema.choices.variantId, row.variantId), eq(schema.choices.correct, true)))
    .limit(1);
  const texts = await loadTexts(row.variantId, input.locale);

  const [open] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.attemptQuestions)
    .where(and(eq(schema.attemptQuestions.attemptId, attempt.id), isNull(schema.attemptQuestions.answerChoiceId)));
  const done = (open?.n ?? 0) === 0;
  if (done && updated.length > 0) await finalize(attempt.id);

  return {
    ok: true,
    done,
    correction: {
      correct: stored?.isCorrect === true,
      correctId: correct?.publicId ?? "",
      explanation: texts?.explanation ?? "",
    },
  };
}

export async function finishAttempt(user: CurrentUser, attemptPublicId: string): Promise<boolean> {
  const attempt = await ownAttempt(user, attemptPublicId);
  if (!attempt) return false;
  if (!attempt.finishedAt) await finalize(attempt.id);
  return true;
}

export type ResultView = {
  attemptId: string;
  kind: AttemptKind;
  correct: number;
  total: number;
  percent: number;
  passPercent: number | null;
  passed: boolean | null;
  byDomain: { code: string; correct: number; total: number }[];
  items: {
    position: number;
    questionId: string;
    retired: boolean;
    stem: string;
    explanation: string;
    isCorrect: boolean;
    choices: { text: string; correct: boolean; selected: boolean }[];
  }[];
};

export async function getResult(user: CurrentUser, attemptPublicId: string, locale: string): Promise<ResultView | "open" | null> {
  const attempt = await ownAttempt(user, attemptPublicId);
  if (!attempt) return null;
  if (!attempt.finishedAt && !(await closeIfExpired(attempt))) return "open";

  const rows = await db
    .select({
      aq: schema.attemptQuestions,
      questionPublicId: schema.questions.publicId,
      status: schema.questions.status,
      domainCode: schema.domains.code,
    })
    .from(schema.attemptQuestions)
    .innerJoin(schema.questions, eq(schema.questions.id, schema.attemptQuestions.questionId))
    .innerJoin(schema.domains, eq(schema.domains.id, schema.questions.domainId))
    .where(eq(schema.attemptQuestions.attemptId, attempt.id))
    .orderBy(asc(schema.attemptQuestions.position));

  const items: ResultView["items"] = [];
  const domainMap = new Map<string, { correct: number; total: number }>();
  let correct = 0;
  let total = 0;

  for (const r of rows) {
    const retired = r.status === "retired";
    const texts = await loadTexts(r.aq.variantId, locale);
    const ids = await choicePublicIds(r.aq.variantId);
    const isCorrect = r.aq.isCorrect === true;
    if (!retired) {
      total += 1;
      if (isCorrect) correct += 1;
      const d = domainMap.get(r.domainCode) ?? { correct: 0, total: 0 };
      d.total += 1;
      if (isCorrect) d.correct += 1;
      domainMap.set(r.domainCode, d);
    }
    items.push({
      position: r.aq.position,
      questionId: r.questionPublicId,
      retired,
      stem: texts?.stem ?? "",
      explanation: texts?.explanation ?? "",
      isCorrect,
      choices: r.aq.choiceOrder.map((id) => ({
        text: texts?.choices.get(id) ?? "",
        correct: ids.get(id)?.correct === true,
        selected: r.aq.answerChoiceId === id,
      })),
    });
  }

  const pct = percent(correct, total);
  return {
    attemptId: attempt.publicId,
    kind: attempt.kind as AttemptKind,
    correct,
    total,
    percent: pct,
    passPercent: attempt.passPercent,
    passed: attempt.passPercent === null ? null : pct >= attempt.passPercent,
    byDomain: [...domainMap.entries()].map(([code, v]) => ({ code, ...v })),
    items,
  };
}

export type HistoryItem = {
  attemptId: string;
  kind: AttemptKind;
  startedAt: string;
  finished: boolean;
  correct: number;
  total: number;
  percent: number;
  passed: boolean | null;
};

export async function listHistory(user: CurrentUser, limit = 50): Promise<HistoryItem[]> {
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(eq(schema.attempts.userId, user.id))
    .orderBy(desc(schema.attempts.startedAt))
    .limit(limit);
  const out: HistoryItem[] = [];
  for (const a of rows) {
    if (!a.finishedAt && (await closeIfExpired(a))) {
      const [fresh] = await db.select().from(schema.attempts).where(eq(schema.attempts.id, a.id)).limit(1);
      if (fresh) Object.assign(a, fresh);
    }
    const c = a.correctCount ?? 0;
    const pct = percent(c, a.size);
    out.push({
      attemptId: a.publicId,
      kind: a.kind as AttemptKind,
      startedAt: a.startedAt.toISOString(),
      finished: a.finishedAt !== null,
      correct: c,
      total: a.size,
      percent: pct,
      passed: a.finishedAt && a.passPercent !== null ? pct >= a.passPercent : null,
    });
  }
  return out;
}

export type DashboardStats = {
  byDomain: { code: string; correct: number; total: number }[];
  mistakes: number;
  readiness: { average: number; passPercent: number; exams: number } | null;
};

export async function getDashboardStats(user: CurrentUser, levelId: number): Promise<DashboardStats> {
  const byDomain = await db.execute<{ code: string; correct: number; total: number }>(sql`
    select d.code,
           count(*) filter (where aq.is_correct)::int as correct,
           count(*)::int as total
    from attempt_questions aq
    join attempts a on a.id = aq.attempt_id
    join questions q on q.id = aq.question_id
    join domains d on d.id = q.domain_id
    where a.user_id = ${user.id} and a.level_id = ${levelId}
      and aq.is_correct is not null and q.status <> 'retired'
    group by d.code, d.position
    order by d.position
  `);

  const [m] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from (
      select distinct on (aq.question_id) aq.question_id, aq.is_correct
      from attempt_questions aq
      join attempts a on a.id = aq.attempt_id
      join questions q on q.id = aq.question_id and q.status = 'validated'
      join question_scopes s on s.question_id = q.id and s.level_id = ${levelId}
      where a.user_id = ${user.id} and aq.answered_at is not null
      order by aq.question_id, aq.answered_at desc
    ) last where last.is_correct = false
  `);

  const exams = await db
    .select()
    .from(schema.attempts)
    .where(
      and(
        eq(schema.attempts.userId, user.id),
        eq(schema.attempts.levelId, levelId),
        eq(schema.attempts.kind, "exam"),
        isNotNull(schema.attempts.finishedAt),
      ),
    )
    .orderBy(desc(schema.attempts.finishedAt))
    .limit(3);

  let readiness: DashboardStats["readiness"] = null;
  if (exams.length > 0) {
    const avg = Math.round(exams.reduce((s, e) => s + percent(e.correctCount ?? 0, e.size), 0) / exams.length);
    readiness = { average: avg, passPercent: exams[0].passPercent ?? 0, exams: exams.length };
  }

  return {
    byDomain: byDomain.map((r) => ({ code: r.code, correct: Number(r.correct), total: Number(r.total) })),
    mistakes: Number(m?.n ?? 0),
    readiness,
  };
}
