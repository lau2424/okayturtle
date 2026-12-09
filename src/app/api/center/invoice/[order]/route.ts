import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/dal/auth";
import { getMyCenterInvoiceUrl } from "@/lib/dal/center-billing";
import { rateLimit } from "@/lib/ratelimit";

// Facture d'un lot : redirige vers la page de facture hébergée par Stripe,
// après contrôle que le lot appartient au centre du compte connecté.
export async function GET(_request: Request, ctx: { params: Promise<{ order: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse(null, { status: 404 });
  if (!(await rateLimit(`center:invoice:${user.id}`, 30, 3600))) return new NextResponse(null, { status: 429 });
  const { order } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{16,32}$/.test(order)) return new NextResponse(null, { status: 404 });
  const url = await getMyCenterInvoiceUrl(user, order);
  // Seule une adresse Stripe est suivie.
  if (!url || !url.startsWith("https://invoice.stripe.com/")) return new NextResponse(null, { status: 404 });
  return NextResponse.redirect(url, 303);
}
