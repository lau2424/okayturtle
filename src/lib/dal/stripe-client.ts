import "server-only";
import Stripe from "stripe";
import { fakePaymentsEnabled } from "../config";

let stripeClient: Stripe | null = null;
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

export function paymentsMode(): "stripe" | "fake" | "off" {
  if (stripe()) return "stripe";
  return fakePaymentsEnabled() ? "fake" : "off";
}

/** Identifiant d'un objet Stripe donné soit en clair, soit développé. */
export function stripeId(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}
