"use server";

// Actions d'administration. Le rôle est vérifié dans chaque fonction de la couche de données
// (requireAdmin), et une seconde fois ici avant toute lecture du formulaire.

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal/auth";
import {
  applyReportProposal, grantAccess, resolveReport, saveFormat, saveQuestionMeta, saveQuestionText, setCorrectChoice, setQuestionStatus, setUserBlocked,
} from "@/lib/dal/admin";
import { MAX_GIFT_UNITS, decideCenter, giftUnits, releaseRefund, restoreLot } from "@/lib/dal/admin-centers";

const id = z.string().regex(/^[A-Za-z0-9_-]{16,32}$/);

function back(formData: FormData, fallback: string): never {
  const to = String(formData.get("back") ?? "");
  redirect(to.startsWith("/admin") && !to.includes("//") ? to : fallback);
}

export async function resolveReportAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ report: id, decision: z.enum(["accepted", "rejected"]) }).safeParse({
    report: formData.get("report"), decision: formData.get("decision"),
  });
  if (input.success) await resolveReport(input.data.report, input.data.decision);
  back(formData, "/admin");
}

export async function questionStatusAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ question: id, status: z.enum(["draft", "reviewed", "validated", "retired"]) }).safeParse({
    question: formData.get("question"), status: formData.get("status"),
  });
  if (input.success) await setQuestionStatus(input.data.question, input.data.status);
  back(formData, "/admin/questions");
}

export async function saveTextAction(formData: FormData) {
  await requireAdmin();
  const choices = formData.getAll("choiceId").map((cid, i) => ({ publicId: String(cid), text: String(formData.getAll("choiceText")[i] ?? "") }));
  const input = z
    .object({
      question: id,
      units: z.enum(["any", "metric", "imperial"]),
      locale: z.string().regex(/^[a-z]{2}$/),
      stem: z.string().min(1).max(2000),
      explanation: z.string().min(1).max(4000),
      choices: z.array(z.object({ publicId: id, text: z.string().min(1).max(600) })).min(2).max(6),
    })
    .safeParse({
      question: formData.get("question"), units: formData.get("units"), locale: formData.get("locale"),
      stem: formData.get("stem"), explanation: formData.get("explanation"), choices,
    });
  if (input.success) {
    await saveQuestionText({
      questionPublicId: input.data.question, units: input.data.units, locale: input.data.locale,
      stem: input.data.stem, explanation: input.data.explanation, choices: input.data.choices,
    });
  }
  back(formData, "/admin/questions");
}

export async function saveFormatAction(formData: FormData) {
  await requireAdmin();
  const counts: Record<string, number> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("count_")) {
      const n = Number(value);
      if (Number.isInteger(n) && n >= 0 && n <= 500) counts[key.slice(6)] = n;
    }
  }
  const input = z
    .object({
      level: id,
      levelName: z.string().min(1).max(120),
      durationMinutes: z.coerce.number().int().min(1).max(600),
      passPercent: z.coerce.number().int().min(1).max(100),
      source: z.string().max(500),
    })
    .safeParse({
      level: formData.get("level"), levelName: formData.get("levelName"), durationMinutes: formData.get("durationMinutes"),
      passPercent: formData.get("passPercent"), source: String(formData.get("source") ?? ""),
    });
  if (input.success) {
    await saveFormat({
      levelPublicId: input.data.level, levelName: input.data.levelName, durationMinutes: input.data.durationMinutes,
      passPercent: input.data.passPercent, source: input.data.source, isDemo: formData.get("isDemo") === "on", counts,
    });
  }
  back(formData, "/admin/formats");
}

export async function blockUserAction(formData: FormData) {
  await requireAdmin();
  const user = id.safeParse(formData.get("user"));
  if (user.success) await setUserBlocked(user.data, formData.get("blocked") === "1");
  back(formData, "/admin/users");
}

export async function grantAccessAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ user: id, tier: z.enum(["divemaster", "instructor"]) }).safeParse({ user: formData.get("user"), tier: formData.get("tier") });
  if (input.success) await grantAccess(input.data.user, input.data.tier);
  back(formData, "/admin/users");
}

export async function applyProposalAction(formData: FormData) {
  await requireAdmin();
  const report = id.safeParse(formData.get("report"));
  if (report.success) await applyReportProposal(report.data);
  back(formData, "/admin");
}

export async function saveMetaAction(formData: FormData) {
  await requireAdmin();
  const input = z
    .object({
      question: id,
      domain: z.string().regex(/^[a-z]{1,20}$/),
      difficulty: z.coerce.number().int().min(1).max(3),
      sourceRef: z.string().max(300),
      levels: z.array(id).max(200),
    })
    .safeParse({
      question: formData.get("question"), domain: formData.get("domain"), difficulty: formData.get("difficulty"),
      sourceRef: String(formData.get("sourceRef") ?? ""), levels: formData.getAll("level").map(String),
    });
  if (input.success) {
    await saveQuestionMeta({
      questionPublicId: input.data.question, domain: input.data.domain, difficulty: input.data.difficulty, sourceRef: input.data.sourceRef,
      safety: formData.get("safety") === "on", isCalc: formData.get("isCalc") === "on", levelPublicIds: input.data.levels,
    });
  }
  back(formData, "/admin/questions");
}

export async function correctChoiceAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ question: id, choice: id }).safeParse({ question: formData.get("question"), choice: formData.get("choice") });
  if (input.success) await setCorrectChoice(input.data.question, input.data.choice);
  back(formData, "/admin/questions");
}

export async function decideCenterAction(formData: FormData) {
  await requireAdmin();
  const input = z
    .object({
      center: id,
      decision: z.enum(["approve", "refuse", "suspend", "reactivate"]),
      note: z.string().trim().max(500).regex(/^[^<>]*$/),
    })
    .safeParse({ center: formData.get("center"), decision: formData.get("decision"), note: String(formData.get("note") ?? "") });
  if (input.success) await decideCenter(input.data.center, input.data.decision, input.data.note);
  back(formData, "/admin/centers");
}

/** Unités offertes à un centre, avec motif obligatoire. */
export async function giftUnitsAction(formData: FormData) {
  await requireAdmin();
  const input = z
    .object({
      center: id,
      tier: z.enum(["divemaster", "instructor"]),
      quantity: z.coerce.number().int().min(1).max(MAX_GIFT_UNITS),
      reason: z.string().trim().min(3).max(300).regex(/^[^<>]*$/),
    })
    .safeParse({ center: formData.get("center"), tier: formData.get("tier"), quantity: formData.get("quantity"), reason: String(formData.get("reason") ?? "") });
  const ok = input.success && (await giftUnits(input.data.center, input.data.tier, input.data.quantity, input.data.reason));
  const center = input.success ? input.data.center : "";
  redirect(center ? `/admin/centers/${center}?m=${ok ? "gift-ok" : "gift-failed"}` : "/admin/centers");
}

/** Lot contesté rétabli (contestation gagnée) : ses unités restantes reviennent au stock. */
export async function restoreLotAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ center: id, lot: id }).safeParse({ center: formData.get("center"), lot: formData.get("lot") });
  const ok = input.success && (await restoreLot(input.data.lot));
  redirect(input.success ? `/admin/centers/${input.data.center}?m=${ok ? "restore-ok" : "restore-failed"}` : "/admin/centers");
}

/** Remboursement resté sans réponse de Stripe : les unités « en cours de remboursement » reviennent au stock. */
export async function releaseRefundAction(formData: FormData) {
  await requireAdmin();
  const input = z.object({ center: id, lot: id }).safeParse({ center: formData.get("center"), lot: formData.get("lot") });
  const ok = input.success && (await releaseRefund(input.data.lot));
  redirect(input.success ? `/admin/centers/${input.data.center}?m=${ok ? "release-ok" : "release-failed"}` : "/admin/centers");
}
