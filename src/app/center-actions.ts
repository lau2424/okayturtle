"use server";

// Actions de l'espace centre. Même règle que app/actions.ts : validation par schéma,
// puis authentification, puis autorisation dans la couche d'accès aux données.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, translatedLocales } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/dal/auth";
import { applyForCenter, closeMyCenter, getMyCenterId, updateMyCenterSettings } from "@/lib/dal/centers";
import { createCenterCheckout } from "@/lib/dal/center-billing";
import { cancelInvitation, resendInvitation, sendInvitations } from "@/lib/dal/center-invitations";
import { parseInviteList } from "@/lib/invite-list";
import { extendStudent } from "@/lib/dal/center-students";
import { requestRefund } from "@/lib/dal/center-refunds";
import { isPackSize, type PackSize } from "@/lib/center-offers";
import { COUNTRIES } from "@/lib/profile";
import { isProd } from "@/lib/config";
import { NEXT_COOKIE } from "@/lib/next-cookie";
import type { FormState } from "./actions";

function lang(formData: FormData): string {
  const parsed = z.enum(locales).safeParse(formData.get("lang"));
  return parsed.success ? parsed.data : "en";
}

/** Visiteur non connecté : on retient qu'il veut créer un espace centre, puis on l'envoie se connecter. */
export async function centerLoginAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const jar = await cookies();
  jar.set(NEXT_COOKIE, "center", { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 3600 });
  redirect(`/${locale}/login`);
}

const noMarkup = /^[^<>\n\r]*$/;
const centerSchema = z.object({
  name: z.string().trim().min(2).max(80).regex(noMarkup),
  country: z.string().refine((c) => COUNTRIES.includes(c)),
  // Numéro de TVA : lettres, chiffres, espaces, points et tirets. Contrôlé par Stripe au paiement.
  vatNumber: z.union([z.literal(""), z.string().trim().regex(/^[A-Za-z0-9 .-]{4,20}$/)]),
  website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(200)]),
  // Seules les langues dont les e-mails sont traduits.
  emailLocale: z.string().refine((l) => (translatedLocales as readonly string[]).includes(l)),
});

/**
 * Erreur et valeurs saisies : React vide le formulaire après l'action, on les réaffiche.
 * `n` change à chaque réponse : le formulaire est remonté avec ces valeurs (un select ignore un nouveau defaultValue).
 */
export type CenterFormState = { error?: string; values?: Record<string, string>; n?: number } | null;

export async function applyCenterAction(prev: CenterFormState, formData: FormData): Promise<CenterFormState> {
  const n = (prev?.n ?? 0) + 1;
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const field = (name: string) => String(formData.get(name) ?? "").trim().slice(0, 300);
  const values = {
    name: field("name"), country: field("country"), vatNumber: field("vatNumber"), website: field("website"), emailLocale: field("emailLocale"),
    terms: formData.get("terms") === "on" ? "on" : "",
  };
  const input = centerSchema.safeParse(values);
  if (!input.success) {
    const first = String(input.error.issues[0]?.path[0] ?? "");
    const map: Record<string, string> = { name: "name", country: "country", vatNumber: "vat", website: "website" };
    return { error: map[first] ?? "generic", values, n };
  }
  if (values.terms !== "on") return { error: "terms", values, n };
  const result = await applyForCenter(user, input.data);
  if (result !== "ok") return { error: result, values, n };
  // L'en-tête commun affiche le lien « Centre » : il doit être recalculé, pas seulement la page.
  revalidatePath("/[lang]", "layout");
  redirect(`/${locale}/center`);
}

export async function closeCenterAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (formData.get("confirm") !== "CLOSE") return { error: "confirm" };
  await closeMyCenter(user);
  revalidatePath("/[lang]", "layout");
  redirect(`/${locale}/center`);
}

/** Achat d'un lot. Le navigateur n'envoie que le palier et la taille : le prix vient de la grille, côté serveur. */
export async function buyPackAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const input = z
    .object({ tier: z.enum(["divemaster", "instructor"]), size: z.coerce.number().int().refine(isPackSize) })
    .safeParse({ tier: formData.get("tier"), size: formData.get("size") });
  if (!input.success) redirect(`/${locale}/center/buy?e=generic`);
  const result = await createCenterCheckout(user, input.data.tier, input.data.size as PackSize, locale);
  if (!result.ok) redirect(`/${locale}/center/buy?e=${result.reason}`);
  redirect(result.url);
}

export type InviteFormState = {
  n: number;
  values: { tier: string; level: string; locale: string; emails: string };
  error?: "stock" | "too-many" | "empty" | "level" | "not-approved" | "limited" | "generic";
  missing?: number;
  sent?: string[];
  failed?: string[];
  rejected?: { email: string; reason: string }[];
} | null;

const inviteSchema = z.object({
  tier: z.enum(["divemaster", "instructor"]),
  level: z.union([z.literal(""), z.string().regex(/^[A-Za-z0-9_-]{8,40}$/)]),
  locale: z.string().refine((l) => (translatedLocales as readonly string[]).includes(l)),
});

/** Envoi d'invitations (écran C6). Après un succès, la liste d'adresses est vidée ; après une erreur, elle est gardée. */
export async function sendInvitationsAction(prev: InviteFormState, formData: FormData): Promise<InviteFormState> {
  const n = (prev?.n ?? 0) + 1;
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const values = {
    tier: String(formData.get("tier") ?? ""), level: String(formData.get("level") ?? ""),
    locale: String(formData.get("emailLocale") ?? ""), emails: String(formData.get("emails") ?? "").slice(0, 40_000),
  };
  const input = inviteSchema.safeParse({ tier: values.tier, level: values.level, locale: values.locale });
  const centerId = await getMyCenterId(user.id);
  if (!input.success || !centerId) return { n, values, error: "generic" };
  const result = await sendInvitations(centerId, user.id, {
    tier: input.data.tier, levelPublicId: input.data.level || null, locale: input.data.locale,
    list: parseInviteList(values.emails, user.email),
  });
  if (!result.ok) return { n, values, error: result.reason, missing: result.missing, rejected: result.rejected };
  // La liste des invitations et le disponible, rendus par la page, doivent suivre.
  revalidatePath(`/${locale}/center/invite`);
  return { n, values: { ...values, emails: "" }, sent: result.sent, failed: result.failed, rejected: result.rejected };
}

/** Renvoi ou annulation d'une invitation (écran C7). Le résultat est annoncé par un paramètre d'adresse. */
export async function invitationRowAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const input = z
    .object({ op: z.enum(["resend", "cancel"]), id: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/) })
    .safeParse({ op: formData.get("op"), id: formData.get("id") });
  const centerId = await getMyCenterId(user.id);
  if (!input.success || !centerId) redirect(`/${locale}/center/invite?m=failed`);
  let m: string;
  if (input.data.op === "cancel") m = (await cancelInvitation(centerId, user.id, input.data.id)) ? "cancelled" : "failed";
  else {
    const r = await resendInvitation(centerId, user.id, input.data.id);
    m = r === "ok" ? "resent" : r === "stock" ? "stock" : r === "failed" ? "send-failed" : r === "limited" ? "limited" : "failed";
  }
  revalidatePath(`/${locale}/center`);
  redirect(`/${locale}/center/invite?m=${m}`);
}

/** Prolongation d'un élève par le centre (règle 28). Le résultat est annoncé par un paramètre d'adresse. */
export async function extendStudentAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const input = z
    .object({ tier: z.enum(["divemaster", "instructor"]), student: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/) })
    .safeParse({ tier: formData.get("tier"), student: formData.get("student") });
  const centerId = await getMyCenterId(user.id);
  if (!input.success || !centerId) redirect(`/${locale}/center/students?m=failed`);
  const r = await extendStudent(centerId, user.id, input.data.student, input.data.tier);
  revalidatePath(`/${locale}/center`);
  if (!r.ok) redirect(`/${locale}/center/students?m=${r.reason === "no-stock" ? "stock" : r.reason === "not-approved" ? "not-approved" : "failed"}`);
  redirect(`/${locale}/center/students?m=extended&until=${r.endsAt.toISOString().slice(0, 10)}`);
}

/** Remboursement des unités inutilisées d'un lot (règle 34), après l'écran de confirmation. */
export async function refundAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const order = z.string().regex(/^[A-Za-z0-9_-]{8,40}$/).safeParse(formData.get("order"));
  const centerId = await getMyCenterId(user.id);
  if (!order.success || !centerId) redirect(`/${locale}/center?m=refund-none`);
  const r = await requestRefund(centerId, user.id, order.data);
  revalidatePath(`/${locale}/center`);
  if (!r.ok) redirect(`/${locale}/center?m=${r.reason === "failed" ? "refund-failed" : "refund-none"}`);
  redirect(`/${locale}/center?m=${r.pending ? "refund-pending" : "refund-ok"}&n=${r.units}&c=${r.cancelled}`);
}

/** Réglages du centre (écran C10) : nom affiché et langue des e-mails, appliqués tout de suite. */
export async function centerSettingsAction(prev: CenterFormState, formData: FormData): Promise<CenterFormState> {
  const n = (prev?.n ?? 0) + 1;
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/center`);
  const values = { name: String(formData.get("name") ?? "").trim().slice(0, 300), emailLocale: String(formData.get("emailLocale") ?? "") };
  const input = centerSchema.pick({ name: true, emailLocale: true }).safeParse(values);
  if (!input.success) return { error: input.error.issues[0]?.path[0] === "name" ? "name" : "generic", values, n };
  const result = await updateMyCenterSettings(user, input.data);
  if (result !== "ok") return { error: result === "limited" ? "limited" : "generic", values, n };
  revalidatePath(`/${locale}/center`);
  return { error: undefined, values: { ...input.data, saved: "1" }, n };
}
