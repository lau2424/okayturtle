import { NextResponse } from "next/server";
import { handleStripeEvent, stripe } from "@/lib/dal/billing";

// Seul point d'entrée qui débloque un accès payant.
export async function POST(request: Request) {
  const client = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!client || !secret || !signature) return new NextResponse(null, { status: 400 });

  // La signature porte sur le corps brut : on ne le transforme pas avant vérification.
  const body = await request.text();
  let event;
  try {
    event = client.webhooks.constructEvent(body, signature, secret);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch {
    // Réponse 500 sans détail : Stripe réessaiera.
    return new NextResponse(null, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
