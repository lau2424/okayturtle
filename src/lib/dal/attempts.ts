import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import { MAX_ATTEMPTS_PER_HOUR, MAX_QUESTIONS_PER_DAY, freeQuota, isAllowedSessionSize, isProd } from "../config";
import type { CurrentUser } from "./auth";
import { covers, freeAnswered, freeRemaining, getAccess } from "./access";
import { STANDARDS_DOMAIN, getLevelSummary, type Tier } from "./catalog";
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
  /** Domaine exclu du tirage : sert à garder les standards hors de la théorie commune. */
  excludeDomainId?: number | null;
  limit: number;
  mistakesOnly?: boolean;
}): Promise<Picked[]> {
  const domainFilter = opts.domainId
    ? sql`and q.domain_id = ${opts.domainId}`
    : opts.excludeDomainId
      ? sql`and q.domain_id <> ${opts.excludeDomainId}`
      : sql``;
  // Les questions de démonstration ne sont jamais servies en production.
  const mockFilter = isProd ? sql`and q.is_mock = false` : sql``;
  const mistakesFilter = opts.mistakesOnly
    ? sql`and (
        select aq.is_correct from attempt_questions aq
        join attempts a on a.id = aq.attempt_id
        where a.user_id = ${opts.userId} and aq.question_id = q.id and aq.answered_at is not null
        order by aq.answered_at desc limit 1
      ) = false`
    : sql``;
  // Une seule question par famille (même connaissance, formulations différentes) : dans chaque famille on garde
  // la formulation la moins vue, puis on sert d'abord les familles les moins vues.
  const rows = await db.execute<Picked>(sql`
    select question_id, variant_id from (
    select distinct on (fam) q.id as question_id, v.id as variant_id, fam, seen, sum(seen) over (partition by fam) as fam_seen
    from questions q
    cross join lateral (select coalesce(q.family, 'q' || q.id) as fam) fam_key
    cross join lateral (
      select count(*) as seen from attempt_questions aq
      join attempts a on a.id = aq.attempt_id
      where a.user_id = ${opts.userId} and aq.question_id = q.id
    ) seen_count
    join question_scopes s on s.question_id = q.id and s.level_id = ${opts.levelId}
    join question_variants v on v.question_id = q.id and v.units in ('any', ${opts.units})
    where q.status = 'validated'
      and exists (
        select 1 from question_texts t
        where t.variant_id = v.id and t.locale = 'en' and t.status = 'published'
      )
      ${mockFilter}
      ${domainFilter}
      ${mistakesFilter}
    order by fam, seen asc, random()
    ) one_per_family
    order by fam_seen asc, random()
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

/**
 * Protection de la banque : nombre de séances par heure et de questions servies par jour.
 * Un dépassement est refusé et inscrit au journal.
 */
async function creationAllowed(user: CurrentUser): Promise<boolean> {
  if (!(await rateLimit(`attempt:create:${user.id}`, MAX_ATTEMPTS_PER_HOUR, 3600))) {
    await audit(user.id, "scrape.suspect", "trop de séances créées en une heure");
    return false;
  }
  const [served] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from attempt_questions aq
    join attempts a on a.id = aq.attempt_id
    where a.user_id = ${user.id} and a.started_at > now() - interval '24 hours'
  `);
  if (Number(served?.n ?? 0) >= MAX_QUESTIONS_PER_DAY) {
    await audit(user.id, "scrape.suspect", "plafond quotidien de questions atteint");
    return false;
  }
  return true;
}

export type Block = "theory" | "standards";

export type StartResult =
  | { ok: true; publicId: string }
  | { ok: false; reason: "no-level" | "quota" | "empty" | "limited" | "locked" | "unavailable" };

export async function startPractice(
  user: CurrentUser,
  input: { size: number; domainCode: string | null; mistakes: boolean; locale: string; block?: Block },
): Promise<StartResult> {
  if (!isAllowedSessionSize(input.size)) return { ok: false, reason: "empty" };
  const level = await getLevelSummary(user.levelId);
  if (!level) return { ok: false, reason: "no-level" };

  const access = await getAccess(user.id);
  let limit = input.size;
  if (!covers(access, level.tier)) {
    const remaining = await freeRemaining(user.id);
    if (remaining <= 0) return { ok: false, reason: "quota" };
    limit = Math.min(limit, remaining);
  }
  if (!(await creationAllowed(user))) return { ok: false, reason: "limited" };

  // Deux blocs : la théorie commune (tous les thèmes sauf les standards) et les standards de la fédération.
  // La revue des erreurs mélange les deux.
  const [standards] = await db.select({ id: schema.domains.id }).from(schema.domains).where(eq(schema.domains.code, STANDARDS_DOMAIN)).limit(1);
  let domainId: number | null = null;
  let excludeDomainId: number | null = null;
  if (input.block === "standards") {
    if (!standards) return { ok: false, reason: "empty" };
    domainId = standards.id;
  } else if (input.domainCode) {
    const [d] = await db.select().from(schema.domains).where(eq(schema.domains.code, input.domainCode)).limit(1);
    if (!d) return { ok: false, reason: "empty" };
    domainId = d.id;
  } else if (!input.mistakes) {
    excludeDomainId = standards?.id ?? null;
  }

  const picked = await pickQuestions({
    userId: user.id,
    levelId: level.levelId,
    units: user.units,
    domainId,
    excludeDomainId,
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

  const [format] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, level.levelId)).limit(1);
  if (!format) return { ok: false, reason: "unavailable" };
  // Un format de démonstration ne sert jamais d'examen blanc en production.
  if (isProd && format.isDemo) return { ok: false, reason: "unavailable" };
  const parts = await db
    .select()
    .from(schema.examFormatDomains)
    .where(eq(schema.examFormatDomains.formatId, format.id));
  if (parts.length === 0) return { ok: false, reason: "unavailable" };
  if (!(await creationAllowed(user))) return { ok: false, reason: "limited" };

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

/**
 * Clôture : calcule la correction côté serveur. Les questions retirées sont neutralisées.
 * Examen : une question sans réponse compte comme fausse. Entraînement : elle ne compte pas, la séance vaut
 * pour les questions répondues (même règle que le ménage des séances abandonnées et que getResult).
 */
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
        ),
        size = (
          select count(*) from attempt_questions aq
          join questions q on q.id = aq.question_id
          where aq.attempt_id = a.id and q.status <> 'retired'
            and (a.kind = 'exam' or aq.answer_choice_id is not null)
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

/** Questions d'une tentative, sans celles qui ont été retirées depuis. */
async function activeRows(attemptId: number) {
  const rows = await db
    .select({ aq: schema.attemptQuestions, status: schema.questions.status })
    .from(schema.attemptQuestions)
    .innerJoin(schema.questions, eq(schema.questions.id, schema.attemptQuestions.questionId))
    .where(eq(schema.attemptQuestions.attemptId, attemptId))
    .orderBy(asc(schema.attemptQuestions.position));
  return rows.filter((r) => r.status !== "retired").map((r) => r.aq);
}

type Texts = {
  stem: string;
  explanation: string;
  usedLocale: string;
  choices: Map<number, string>;
};
type ChoiceInfo = Map<number, { publicId: string; correct: boolean }>;

/** Charge en deux requêtes les textes et les propositions de plusieurs variantes. */
async function loadMany(variantIds: number[], locale: string): Promise<{ texts: Map<number, Texts>; choices: Map<number, ChoiceInfo> }> {
  const texts = new Map<number, Texts>();
  const choices = new Map<number, ChoiceInfo>();
  if (variantIds.length === 0) return { texts, choices };

  const textRows = await db
    .select()
    .from(schema.questionTexts)
    .where(
      and(
        inArray(schema.questionTexts.variantId, variantIds),
        inArray(schema.questionTexts.locale, [locale, "en"]),
        eq(schema.questionTexts.status, "published"),
      ),
    );
  for (const id of variantIds) {
    const mine = textRows.filter((r) => r.variantId === id);
    const text = mine.find((r) => r.locale === locale) ?? mine.find((r) => r.locale === "en");
    if (text) texts.set(id, { stem: text.stem, explanation: text.explanation, usedLocale: text.locale, choices: new Map() });
  }

  const choiceRows = await db
    .select({
      id: schema.choices.id,
      variantId: schema.choices.variantId,
      publicId: schema.choices.publicId,
      correct: schema.choices.correct,
      locale: schema.choiceTexts.locale,
      text: schema.choiceTexts.text,
    })
    .from(schema.choices)
    .innerJoin(schema.choiceTexts, eq(schema.choiceTexts.choiceId, schema.choices.id))
    .where(and(inArray(schema.choices.variantId, variantIds), inArray(schema.choiceTexts.locale, [locale, "en"])));
  for (const r of choiceRows) {
    if (!choices.has(r.variantId)) choices.set(r.variantId, new Map());
    choices.get(r.variantId)!.set(r.id, { publicId: r.publicId, correct: r.correct });
  }
  // L'anglais d'abord, puis la langue réellement servie par-dessus.
  for (const pass of ["en", "used"] as const) {
    for (const r of choiceRows) {
      const t = texts.get(r.variantId);
      if (!t) continue;
      if (pass === "en" ? r.locale === "en" : r.locale === t.usedLocale) t.choices.set(r.id, r.text);
    }
  }
  return { texts, choices };
}

export type QuestionView = {
  attemptId: string;
  kind: AttemptKind;
  // Thème de la séance, quand elle porte sur un seul thème. Sert à annoncer le type de séance.
  domainCode: string | null;
  position: number; // identifiant de la question dans la tentative, utilisé pour répondre
  number: number; // rang affiché, sans les questions retirées
  total: number;
  prevPosition: number | null;
  nextPosition: number | null;
  // Temps restant calculé par le serveur : l'horloge de l'appareil n'intervient pas.
  remainingSeconds: number | null;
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

  const rows = await activeRows(attempt.id);
  if (rows.length === 0) {
    await finalize(attempt.id);
    return { finished: true };
  }
  const answeredCount = rows.filter((r) => r.answerChoiceId !== null).length;
  const firstOpen = rows.find((r) => r.answerChoiceId === null);

  let row;
  if (attempt.kind === "exam") {
    row = (position ? rows.find((r) => r.position === position) : undefined) ?? firstOpen ?? rows[0];
  } else {
    // Entraînement : toutes les questions ont une réponse (cas d'une question retirée en route) : on clôt.
    if (!firstOpen) {
      await finalize(attempt.id);
      return { finished: true };
    }
    row = firstOpen;
  }

  const [question] = await db.select().from(schema.questions).where(eq(schema.questions.id, row.questionId)).limit(1);
  const { texts: textMap, choices: choiceMap } = await loadMany([row.variantId], locale);
  const texts = textMap.get(row.variantId);
  const ids = choiceMap.get(row.variantId);
  if (!question || !texts || !ids) return null;

  const index = rows.findIndex((r) => r.id === row.id);
  const [sessionDomain] = attempt.domainId
    ? await db.select({ code: schema.domains.code }).from(schema.domains).where(eq(schema.domains.id, attempt.domainId)).limit(1)
    : [];
  return {
    attemptId: attempt.publicId,
    kind: attempt.kind as AttemptKind,
    domainCode: sessionDomain?.code ?? null,
    position: row.position,
    number: index + 1,
    total: rows.length,
    prevPosition: index > 0 ? rows[index - 1].position : null,
    nextPosition: index < rows.length - 1 ? rows[index + 1].position : null,
    remainingSeconds: attempt.deadlineAt ? Math.max(0, Math.ceil((attempt.deadlineAt.getTime() - Date.now()) / 1000)) : null,
    questionId: question.publicId,
    isMock: question.isMock,
    stem: texts.stem,
    choices: row.choiceOrder.map((id) => ({ id: ids.get(id)?.publicId ?? "", text: texts.choices.get(id) ?? "" })),
    translationState: locale === "en" ? "reference" : texts.usedLocale === locale ? "machine" : "fallback",
    selectedId: row.answerChoiceId ? (ids.get(row.answerChoiceId)?.publicId ?? null) : null,
    answeredCount,
    correction: null,
  };
}

export type AnswerResult =
  | { ok: true; done: boolean; correction: { correct: boolean; correctId: string; explanation: string } | null }
  | { ok: false; reason: "not-found" | "closed" | "invalid" | "limited" | "quota" };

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
    .select({ aq: schema.attemptQuestions, status: schema.questions.status })
    .from(schema.attemptQuestions)
    .innerJoin(schema.questions, eq(schema.questions.id, schema.attemptQuestions.questionId))
    .where(and(eq(schema.attemptQuestions.attemptId, attempt.id), eq(schema.attemptQuestions.position, input.position)))
    .limit(1);
  // Une question retirée n'accepte plus de réponse.
  if (!row || row.status === "retired") return { ok: false, reason: "invalid" };
  const aq = row.aq;

  const [choice] = await db
    .select()
    .from(schema.choices)
    .where(and(eq(schema.choices.publicId, input.choicePublicId), eq(schema.choices.variantId, aq.variantId)))
    .limit(1);
  if (!choice) return { ok: false, reason: "invalid" };

  if (attempt.kind === "exam") {
    // Réponse modifiable jusqu'à la fin, aucune correction renvoyée.
    await db
      .update(schema.attemptQuestions)
      .set({ answerChoiceId: choice.id, answeredAt: new Date() })
      .where(eq(schema.attemptQuestions.id, aq.id));
    return { ok: true, done: false, correction: null };
  }

  const [level] = await db.select({ tier: schema.levels.tier }).from(schema.levels).where(eq(schema.levels.id, attempt.levelId)).limit(1);
  const paid = covers(await getAccess(user.id), (level?.tier ?? "instructor") as Tier);

  // Entraînement : une seule réponse par question (protège aussi du double envoi).
  // Compte gratuit : le quota est vérifié et la réponse enregistrée sous verrou,
  // pour que deux requêtes simultanées ne puissent pas le dépasser.
  const outcome = await db.transaction(async (tx) => {
    if (!paid && aq.answerChoiceId === null) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext((select email_canonical from users where id = ${user.id})))`);
      if ((await freeAnswered(user.id, tx)) >= freeQuota()) return "quota" as const;
    }
    const updated = await tx
      .update(schema.attemptQuestions)
      .set({ answerChoiceId: choice.id, isCorrect: choice.correct, answeredAt: new Date() })
      .where(and(eq(schema.attemptQuestions.id, aq.id), isNull(schema.attemptQuestions.answerChoiceId)))
      .returning({ id: schema.attemptQuestions.id });
    return updated.length > 0 ? ("stored" as const) : ("already" as const);
  });
  if (outcome === "quota") return { ok: false, reason: "quota" };

  const [stored] = await db.select().from(schema.attemptQuestions).where(eq(schema.attemptQuestions.id, aq.id)).limit(1);
  const { texts, choices } = await loadMany([aq.variantId], input.locale);
  const correctEntry = [...(choices.get(aq.variantId)?.values() ?? [])].find((c) => c.correct);

  const open = (await activeRows(attempt.id)).filter((r) => r.answerChoiceId === null).length;
  const done = open === 0;
  if (done) await finalize(attempt.id);

  return {
    ok: true,
    done,
    correction: {
      correct: stored?.isCorrect === true,
      correctId: correctEntry?.publicId ?? "",
      explanation: texts.get(aq.variantId)?.explanation ?? "",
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
  /** Fédération du niveau préparé : sert à nommer le thème « Standards » comme au tableau de bord. */
  federationName: string;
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
    translated: boolean;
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

  const { texts: textMap, choices: choiceMap } = await loadMany(rows.map((r) => r.aq.variantId), locale);
  const items: ResultView["items"] = [];
  const domainMap = new Map<string, { correct: number; total: number }>();
  let correct = 0;
  let total = 0;

  for (const r of rows) {
    // Entraînement arrêté en route : les questions jamais vues ne sont ni comptées ni listées.
    if (attempt.kind !== "exam" && r.aq.answerChoiceId === null) continue;
    const retired = r.status === "retired";
    const texts = textMap.get(r.aq.variantId);
    const ids = choiceMap.get(r.aq.variantId);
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
      translated: locale !== "en" && texts?.usedLocale === locale,
      stem: texts?.stem ?? "",
      explanation: texts?.explanation ?? "",
      isCorrect,
      choices: r.aq.choiceOrder.map((id) => ({
        text: texts?.choices.get(id) ?? "",
        correct: ids?.get(id)?.correct === true,
        selected: r.aq.answerChoiceId === id,
      })),
    });
  }

  const pct = percent(correct, total);
  const [fed] = await db
    .select({ name: schema.federations.name })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(eq(schema.levels.id, attempt.levelId))
    .limit(1);
  return {
    federationName: fed?.name ?? "",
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

export type InProgress = { attemptId: string; kind: AttemptKind; domainCode: string | null; answered: number; total: number };

/** Séance la plus récente encore ouverte, pour proposer de la reprendre. */
export async function getInProgress(user: CurrentUser): Promise<InProgress | null> {
  const open = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, user.id), isNull(schema.attempts.finishedAt)))
    .orderBy(desc(schema.attempts.startedAt))
    .limit(5);
  for (const a of open) {
    if (await closeIfExpired(a)) continue;
    const [n] = await db.execute<{ n: number }>(sql`
      select count(*) filter (where answer_choice_id is not null)::int as n from attempt_questions where attempt_id = ${a.id}
    `);
    const [d] = a.domainId ? await db.select({ code: schema.domains.code }).from(schema.domains).where(eq(schema.domains.id, a.domainId)).limit(1) : [];
    return { attemptId: a.publicId, kind: a.kind as AttemptKind, domainCode: d?.code ?? null, answered: Number(n?.n ?? 0), total: a.size };
  }
  return null;
}

export type DashboardStats = {
  byDomain: { code: string; correct: number; total: number }[];
  mistakes: number;
  readiness: { average: number; passPercent: number; exams: number } | null;
};

/** Statistiques d'un compte. Aussi lues par un centre, pour un élève qui partage sa progression (écran C8). */
export async function getDashboardStats(user: { id: number }, levelId: number): Promise<DashboardStats> {
  // Scores par domaine : toutes fédérations confondues, car les questions de théorie sont communes.
  // Seules les questions auxquelles le candidat a réellement répondu comptent.
  const byDomain = await db.execute<{ code: string; correct: number; total: number }>(sql`
    select d.code,
           count(*) filter (where aq.is_correct)::int as correct,
           count(*)::int as total
    from attempt_questions aq
    join attempts a on a.id = aq.attempt_id
    join questions q on q.id = aq.question_id
    join domains d on d.id = q.domain_id
    where a.user_id = ${user.id}
      and aq.answer_choice_id is not null and aq.is_correct is not null and q.status <> 'retired'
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

  // La préparation à l'examen reste propre au niveau : elle dépend de son format et de son seuil.
  const exams = await db
    .select()
    .from(schema.attempts)
    .where(
      and(
        eq(schema.attempts.userId, user.id),
        eq(schema.attempts.levelId, levelId),
        eq(schema.attempts.kind, "exam"),
        isNotNull(schema.attempts.finishedAt),
        // Un examen terminé sans aucune réponse (abandonné) ne dit rien du niveau du candidat.
        sql`exists (select 1 from attempt_questions aq where aq.attempt_id = ${schema.attempts.id} and aq.answer_choice_id is not null)`,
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
