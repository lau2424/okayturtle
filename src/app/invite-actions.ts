"use server";

// Actions de la page d'invitation, côté élève (écrans E3 à E5 de docs/21).

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale, locales } from "@/lib/i18n/config";
import { clientIp, getCurrentUser, openSession, requestMagicLink } from "@/lib/dal/auth";
import { setShareConsent } from "@/lib/dal/center-students";
import { rateLimit } from "@/lib/ratelimit";
import { hashToken } from "@/lib/ids";
import { activateInvitation, getInvitationByToken } from "@/lib/dal/center-invitations";
import { profilePending } from "@/lib/dal/profile";
import { isProd } from "@/lib/config";
import { NEXT_COOKIE } from "@/lib/next-cookie";

function lang(formData: FormData): string {
  const parsed = z.enum(locales).safeParse(formData.get("lang"));
  return parsed.success ? parsed.data : "en";
}

const tokenSchema = z.string().min(20).max(100);
const idSchema = z.string().regex(/^[A-Za-z0-9_-]{16,32}$/);

/**
 * Activation. Avec le jeton de l'e-mail : adresse sans compte confirmé, le compte est créé et la session ouverte.
 * Avec l'identifiant public : compte connecté dont l'adresse est celle de l'invitation.
 */
export async function activateInviteAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const share = formData.get("share") === "on";
  const applyLevel = formData.get("applyLevel") === "on";
  const token = tokenSchema.safeParse(formData.get("token"));
  const id = idSchema.safeParse(formData.get("id"));

  // Limite propre à l'activation (règle 26) : par invitation, et par adresse IP assez large pour une classe
  // entière qui active sur le wifi du centre.
  // Clé : l'invitation elle-même, quel que soit le lien utilisé (premier e-mail, rappel ou identifiant public).
  const target = token.success ? await getInvitationByToken(token.data) : null;
  const key = target ? target.publicId : token.success ? hashToken(token.data).slice(0, 32) : id.success ? id.data : "none";
  if (!(await rateLimit(`invite:${key}`, 10, 3600)) || !(await rateLimit(`invite-ip:${await clientIp()}`, 120, 3600))) {
    redirect(`/${locale}/invite?${token.success ? `token=${encodeURIComponent(token.data)}` : `id=${id.success ? id.data : ""}`}&e=limited`);
  }

  if (token.success) {
    const r = await activateInvitation({ token: token.data }, { share, applyLevel: true, locale: isLocale(locale) ? locale : "en" });
    if (!r.ok) redirect(`/${locale}/invite?token=${encodeURIComponent(token.data)}&e=${r.reason}`);
    await openSession(r.userId, "candidate");
    revalidatePath("/[lang]", "layout");
    redirect((await profilePending(r.userId)) ? `/${locale}/welcome` : `/${locale}/dashboard`);
  }

  if (!id.success) redirect(`/${locale}/invite?e=invalid`);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/invite?id=${id.data}`);
  const r = await activateInvitation({ publicId: id.data, sessionUserId: user.id }, { share, applyLevel, locale });
  if (!r.ok) redirect(`/${locale}/invite?id=${id.data}&e=${r.reason}`);
  revalidatePath("/[lang]", "layout");
  redirect(`/${locale}/dashboard`);
}

/**
 * Adresse qui a déjà un compte (écran E4) : lien de connexion habituel, puis retour sur l'invitation.
 * L'adresse vient de l'invitation, jamais du formulaire.
 */
export async function inviteLoginAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  // Le jeton de l'e-mail est exigé : l'identifiant public seul ne permet pas de faire envoyer des e-mails à l'invité.
  const token = tokenSchema.safeParse(formData.get("token"));
  if (!token.success) redirect(`/${locale}/invite?e=invalid`);
  const view = await getInvitationByToken(token.data);
  const back = `/${locale}/invite?token=${encodeURIComponent(token.data)}`;
  if (!view || view.state !== "pending") redirect(back);
  const jar = await cookies();
  jar.set(NEXT_COOKIE, `invite:${view.publicId}`, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 3600 });
  const result = await requestMagicLink(view.email, isLocale(locale) ? locale : "en");
  if (result === "limited") redirect(`${back}&e=limited`);
  redirect(`/${locale}/login/sent`);
}

/** Donne ou retire l'accord de partage avec un centre, depuis la page Compte (écran E7). */
export async function shareAction(formData: FormData): Promise<void> {
  const locale = lang(formData);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const input = z
    .object({ center: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/), share: z.enum(["on", "off"]) })
    .safeParse({ center: formData.get("center"), share: formData.get("share") });
  if (input.success) await setShareConsent(user.id, input.data.center, input.data.share === "on");
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account`);
}
