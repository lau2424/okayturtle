"use server";

// Actions de l'espace centre. Même règle que app/actions.ts : validation par schéma,
// puis authentification, puis autorisation dans la couche d'accès aux données.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, translatedLocales } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/dal/auth";
import { applyForCenter, closeMyCenter } from "@/lib/dal/centers";
import { createCenterCheckout } from "@/lib/dal/center-billing";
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
