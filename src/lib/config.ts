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

/** Adresse canonique : sans alias « +xxx », et sans points pour Gmail. */
export function canonicalEmail(email: string): string {
  const [localRaw, domainRaw = ""] = email.trim().toLowerCase().split("@");
  let local = localRaw.split("+")[0];
  let domain = domainRaw;
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}
