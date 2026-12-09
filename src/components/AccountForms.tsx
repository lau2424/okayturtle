"use client";

import { useActionState } from "react";
import { deleteAccountAction, updateAccountAction, type FormState } from "@/app/actions";
import { locales, localeNames, translatedLocales } from "@/lib/i18n/config";

export function PreferencesForm({ lang, units, labels }: { lang: string; units: string; labels: { language: string; soon: string; units: string; metric: string; imperial: string; save: string; error: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateAccountAction, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label className="label" htmlFor="locale">{labels.language}</label>
        <select className="field" id="locale" name="locale" defaultValue={lang}>
          {locales.map((l) => {
            const ready = translatedLocales.includes(l);
            return (<option key={l} value={l} disabled={!ready && l !== lang}>{localeNames[l]}{ready ? "" : ` (${labels.soon})`}</option>);
          })}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="units">{labels.units}</label>
        <select className="field" id="units" name="units" defaultValue={units}>
          <option value="metric">{labels.metric}</option>
          <option value="imperial">{labels.imperial}</option>
        </select>
      </div>
      {state?.error && <p className="notice notice-warn" role="alert">{labels.error}</p>}
      <button className="btn btn-primary" type="submit" disabled={pending}>{labels.save}</button>
    </form>
  );
}

export function DeleteForm({ lang, labels }: { lang: string; labels: { hint: string; confirm: string; cta: string; error: string; center: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountAction, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <p>{labels.hint}</p>
      <div>
        <label className="label" htmlFor="confirm">{labels.confirm}</label>
        <input className="field" id="confirm" name="confirm" autoComplete="off" dir="ltr" />
      </div>
      {state?.error && <p className="notice notice-warn" role="alert">{state.error === "confirm" ? labels.confirm : state.error === "center" ? labels.center : labels.error}</p>}
      <button className="btn btn-light" type="submit" disabled={pending}>{labels.cta}</button>
    </form>
  );
}
