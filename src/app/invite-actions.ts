"use server";

// Actions de la page d'invitation, côté élève (écrans E3 à E5 de docs/21).

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale, locales } from "@/lib/i18n/config";
import { getCurrentUser, openSession, requestMagicLink } from "@/lib/dal/auth";
import { activateInvitation, getInvitationByPublicId } from "@/lib/dal/center-invitations";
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
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) redirect(`/${locale}/invite?e=invalid`);
  const view = await getInvitationByPublicId(id.data);
  if (!view || view.state !== "pending") redirect(`/${locale}/invite?id=${id.data}`);
  const jar = await cookies();
  jar.set(NEXT_COOKIE, `invite:${id.data}`, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 3600 });
  const result = await requestMagicLink(view.email, isLocale(locale) ? locale : "en");
  if (result === "limited") redirect(`/${locale}/invite?id=${id.data}&e=limited`);
  redirect(`/${locale}/login/sent`);
}
