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
