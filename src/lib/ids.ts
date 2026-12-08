import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Identifiant public aléatoire et non devinable (128 bits). */
export function newPublicId(): string {
  return randomBytes(16).toString("base64url");
}

/** Jeton secret (256 bits), envoyé une seule fois puis stocké haché. */
export function newSecretToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
