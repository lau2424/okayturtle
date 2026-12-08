import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { rateLimit } from "../ratelimit";
import type { CurrentUser } from "./auth";

/**
 * Signalement d'un candidat. Le texte proposé est un contenu non fiable :
 * stocké tel quel, toujours affiché en texte brut, jamais publié sans validation.
 */
export async function createReport(
  user: CurrentUser,
  input: { questionPublicId: string; kind: "content" | "translation"; comment: string; proposedText: string; locale: string },
): Promise<"ok" | "limited" | "invalid"> {
  if (!(await rateLimit(`report:${user.id}`, 20, 3600))) return "limited";
  const [q] = await db
    .select({ id: schema.questions.id })
    .from(schema.questions)
    .where(eq(schema.questions.publicId, input.questionPublicId))
    .limit(1);
  if (!q) return "invalid";
  // Le candidat ne peut signaler qu'une question qui lui a été servie.
  const [served] = await db
    .select({ id: schema.attemptQuestions.id, variantId: schema.attemptQuestions.variantId })
    .from(schema.attemptQuestions)
    .innerJoin(schema.attempts, eq(schema.attempts.id, schema.attemptQuestions.attemptId))
    .where(and(eq(schema.attempts.userId, user.id), eq(schema.attemptQuestions.questionId, q.id)))
    .orderBy(desc(schema.attemptQuestions.id))
    .limit(1);
  if (!served) return "invalid";
  await db.insert(schema.reports).values({
    publicId: newPublicId(),
    userId: user.id,
    questionId: q.id,
    variantId: served.variantId,
    locale: input.locale,
    kind: input.kind,
    comment: input.comment.slice(0, 1000),
    proposedText: input.proposedText.slice(0, 2000),
  });
  return "ok";
}
