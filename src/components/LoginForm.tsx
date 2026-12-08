"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "@/app/actions";

export function LoginForm({ lang, labels }: { lang: string; labels: { email: string; submit: string; invalid: string; limited: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, null);
  return (
    <form action={action} className="stack" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label className="label" htmlFor="email">{labels.email}</label>
        <input className="field" id="email" name="email" type="email" inputMode="email" autoComplete="email" required dir="ltr" />
      </div>
      {state?.error && <p className="notice notice-warn" role="alert">{state.error === "limited" ? labels.limited : labels.invalid}</p>}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>{labels.submit}</button>
    </form>
  );
}
