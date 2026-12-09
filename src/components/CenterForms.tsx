"use client";

import { useActionState } from "react";
import { applyCenterAction, closeCenterAction, type CenterFormState } from "@/app/center-actions";
import type { FormState } from "@/app/actions";

type ApplyLabels = {
  name: string; country: string; vat: string; website: string; emailLocale: string; terms: string; termsLink: string; submit: string;
  errors: Record<string, string>;
};

export function CenterApplyForm({
  lang, countries, locales, values, termsHref, labels,
}: {
  lang: string;
  countries: { code: string; name: string }[];
  locales: { code: string; name: string }[];
  values: { name: string; country: string; vatNumber: string; website: string; emailLocale: string };
  termsHref: string;
  labels: ApplyLabels;
}) {
  const [state, action, pending] = useActionState<CenterFormState, FormData>(applyCenterAction, null);
  // Après une erreur, les champs reprennent ce que le gérant avait saisi.
  const v = { ...values, terms: "", ...state?.values };
  return (
    <form key={state?.n ?? 0} action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label className="label" htmlFor="name">{labels.name}</label>
        <input className="field" id="name" name="name" required minLength={2} maxLength={80} defaultValue={v.name} autoComplete="organization" />
      </div>
      <div>
        <label className="label" htmlFor="country">{labels.country}</label>
        <select className="field" id="country" name="country" required defaultValue={v.country}>
          <option value="" disabled>—</option>
          {countries.map((c) => (<option key={c.code} value={c.code}>{c.name}</option>))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="vatNumber">{labels.vat}</label>
        <input className="field" id="vatNumber" name="vatNumber" maxLength={20} defaultValue={v.vatNumber} dir="ltr" autoComplete="off" />
      </div>
      <div>
        <label className="label" htmlFor="website">{labels.website}</label>
        <input className="field" id="website" name="website" type="url" maxLength={200} defaultValue={v.website} dir="ltr" placeholder="https://" />
      </div>
      <div>
        <label className="label" htmlFor="emailLocale">{labels.emailLocale}</label>
        <select className="field" id="emailLocale" name="emailLocale" defaultValue={v.emailLocale}>
          {locales.map((l) => (<option key={l.code} value={l.code}>{l.name}</option>))}
        </select>
      </div>
      <p>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="terms" required className="mt-1.5" defaultChecked={v.terms === "on"} />
          <span>{labels.terms}. <a className="link" href={termsHref} target="_blank" rel="noopener">{labels.termsLink}</a></span>
        </label>
      </p>
      {state?.error && <p className="notice notice-warn" role="alert">{labels.errors[state.error] ?? labels.errors.generic}</p>}
      <button className="btn btn-primary" type="submit" disabled={pending}>{labels.submit}</button>
    </form>
  );
}

export function CloseCenterForm({ lang, labels }: { lang: string; labels: { hint: string; confirm: string; cta: string; error: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(closeCenterAction, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <p>{labels.hint}</p>
      <div>
        <label className="label" htmlFor="confirm-close">{labels.confirm}</label>
        <input className="field" id="confirm-close" name="confirm" autoComplete="off" dir="ltr" />
      </div>
      {state?.error && <p className="notice notice-warn" role="alert">{state.error === "confirm" ? labels.confirm : labels.error}</p>}
      <button className="btn btn-light" type="submit" disabled={pending}>{labels.cta}</button>
    </form>
  );
}
