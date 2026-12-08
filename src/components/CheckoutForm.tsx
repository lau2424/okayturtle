"use client";

import { useActionState, useId } from "react";
import { checkoutAction, type FormState } from "@/app/actions";

export function CheckoutForm({ lang, tier, labels }: { lang: string; tier: "divemaster" | "instructor"; labels: { buy: string; waiver: string; waiverRequired: string; off: string; generic: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(checkoutAction, null);
  const id = useId();
  return (
    <form action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      {/* Seul le palier est envoyé. Le prix est choisi par le serveur. */}
      <input type="hidden" name="tier" value={tier} />
      <label className="flex items-start gap-2 text-sm" htmlFor={id}>
        <input id={id} type="checkbox" name="waiver" className="mt-1 w-5 h-5 flex-none accent-[#213E6D]" />
        <span>{labels.waiver}</span>
      </label>
      {state?.error && (
        <p className="notice notice-warn" role="alert">
          {state.error === "waiver" ? labels.waiverRequired : state.error === "off" ? labels.off : labels.generic}
        </p>
      )}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>{labels.buy}</button>
    </form>
  );
}
