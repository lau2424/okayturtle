import "server-only";

export const SESSION_COOKIE = "ot_session";
// Durées provisoires (question ouverte n° 44)
export const SESSION_DAYS = 30;
export const ADMIN_SESSION_HOURS = 2;
export const MAGIC_LINK_MINUTES = 15;
export const ACCESS_DAYS = 30;

export function appUrl(): string {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function freeQuota(): number {
  const n = Number(process.env.FREE_QUESTION_QUOTA);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 20;
}

export const isProd = process.env.NODE_ENV === "production";

/** Paiement simulé : jamais en production, même si la variable est posée. */
export function fakePaymentsEnabled(): boolean {
  return !isProd && process.env.DEV_FAKE_PAYMENTS === "1" && !process.env.STRIPE_SECRET_KEY;
}

// Protection de la banque : plafonds par compte (question ouverte n° 43, valeurs provisoires).
export const MAX_ATTEMPTS_PER_HOUR = 12;
export const MAX_QUESTIONS_PER_DAY = 300;
// Tailles de séance décidées par le porteur du projet.
export const SESSION_SIZES = [20, 30] as const;
// Séance courte lancée depuis un thème du tableau de bord (décidé par le porteur du projet le 2026-12-09).
export const THEME_SESSION_SIZE = 6;
/** Tailles acceptées par le serveur : celles du sélecteur, plus la séance courte par thème. */
export function isAllowedSessionSize(n: number): boolean {
  return n === THEME_SESSION_SIZE || (SESSION_SIZES as readonly number[]).includes(n);
}

export { canonicalEmail } from "./canonical-email";

/** Identité de l'éditeur, affichée dans les pages légales. Rien n'est inventé : tout vient de l'environnement. */
export function legalIdentity() {
  return {
    company: process.env.LEGAL_COMPANY || "",
    address: process.env.LEGAL_ADDRESS || "",
    registration: process.env.LEGAL_REGISTRATION || "",
    vat: process.env.LEGAL_VAT || "",
    email: process.env.LEGAL_EMAIL || "",
    reviewed: process.env.LEGAL_REVIEWED === "1",
  };
}
