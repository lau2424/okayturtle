"use client";

import { useActionState } from "react";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { applyCenterAction, centerSettingsAction, closeCenterAction, extendStudentAction, refundAction, sendInvitationsAction, type CenterFormState, type InviteFormState } from "@/app/center-actions";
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

type InviteLabels = {
  tier: string; level: string; levelNone: string; locale: string; emails: string; submit: string; available: string; availableOne: string;
  sent: string; failed: string; rejected: string; reasons: Record<string, string>; errors: Record<string, string>;
};

/** Formulaire d'invitation (écran C6). Les niveaux proposés suivent le palier choisi. */
export function InviteForm({
  lang, tiers, levels, locales, defaults, labels,
}: {
  lang: string;
  tiers: { key: "divemaster" | "instructor"; name: string; available: number }[];
  levels: { publicId: string; name: string; federation: string; tier: string }[];
  locales: { code: string; name: string }[];
  defaults: { tier: string; locale: string };
  labels: InviteLabels;
}) {
  const [state, action, pending] = useActionState<InviteFormState, FormData>(sendInvitationsAction, null);
  const v = { level: "", emails: "", ...defaults, ...state?.values };
  const [tier, setTier] = useState(v.tier);
  // Une unité Divemaster ne prépare qu'aux niveaux Divemaster ; une unité moniteur couvre les deux.
  const shown = levels.filter((l) => tier === "instructor" || l.tier === "divemaster");
  const reason = (r: string) => labels.reasons[r] ?? r;
  return (
    <form key={state?.n ?? 0} action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <fieldset className="stack">
        <legend className="label">{labels.tier}</legend>
        {tiers.map((t) => (
          <label key={t.key} className="flex items-center gap-2">
            <input type="radio" name="tier" value={t.key} defaultChecked={v.tier === t.key} onChange={() => setTier(t.key)} />
            <span>{t.name} <span className="muted text-sm">· {(t.available === 1 ? labels.availableOne : labels.available).replace("{n}", String(t.available))}</span></span>
          </label>
        ))}
      </fieldset>
      <div>
        <label className="label" htmlFor="level">{labels.level}</label>
        <select className="field" id="level" name="level" defaultValue={shown.some((l) => l.publicId === v.level) ? v.level : ""}>
          <option value="">{labels.levelNone}</option>
          {shown.map((l) => (<option key={l.publicId} value={l.publicId}>{l.federation} · {l.name}</option>))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="emailLocale">{labels.locale}</label>
        <select className="field" id="emailLocale" name="emailLocale" defaultValue={v.locale}>
          {locales.map((l) => (<option key={l.code} value={l.code}>{l.name}</option>))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="emails">{labels.emails}</label>
        <textarea className="field min-h-40" id="emails" name="emails" required defaultValue={v.emails} dir="ltr" autoComplete="off" spellCheck={false} />
      </div>
      {state?.error && (
        <p className="notice notice-warn" role="alert">
          {(labels.errors[state.error] ?? labels.errors.generic).replace("{n}", String(state.missing ?? ""))}
        </p>
      )}
      {state?.sent && (
        <div className="notice" role="status">
          <p>{labels.sent.replace("{n}", String(state.sent.length))}</p>
          {state.failed && state.failed.length > 0 && (<p>{labels.failed} {state.failed.join(", ")}</p>)}
        </div>
      )}
      {state?.rejected && state.rejected.length > 0 && (
        <div className="notice notice-warn">
          <p>{labels.rejected}</p>
          <ul className="list-disc ps-6 break-all">
            {state.rejected.map((r, i) => (<li key={i}>{r.email} : {reason(r.reason)}</li>))}
          </ul>
        </div>
      )}
      <button className="btn btn-primary" type="submit" disabled={pending}>{labels.submit}</button>
    </form>
  );
}

function ExtendButton({ label, aria }: { label: string; aria: string }) {
  // Désactivé pendant l'envoi : un double clic débiterait deux unités.
  const { pending } = useFormStatus();
  return <button className="btn btn-light btn-sm" type="submit" disabled={pending} aria-label={aria}>{label}</button>;
}

/** Prolongation d'un élève (écran C7) : choix du palier, puis une unité débitée tout de suite. */
export function ExtendForm({
  lang, student, email, tiers, labels,
}: {
  lang: string; student: string; email: string;
  tiers: { key: "divemaster" | "instructor"; name: string; available: number }[];
  labels: { extend: string; tier: string; sep: string };
}) {
  const usable = tiers.filter((t) => t.available > 0);
  if (usable.length === 0) return null;
  return (
    <form action={extendStudentAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="student" value={student} />
      {usable.length === 1 ? (
        <input type="hidden" name="tier" value={usable[0].key} />
      ) : (
        <select className="field w-auto py-1" name="tier" aria-label={`${labels.tier}${labels.sep}${email}`} defaultValue={usable[0].key}>
          {usable.map((t) => (<option key={t.key} value={t.key}>{t.name}</option>))}
        </select>
      )}
      <ExtendButton label={usable.length === 1 ? `${labels.extend} · ${usable[0].name}` : labels.extend} aria={`${labels.extend}${labels.sep}${email}`} />
    </form>
  );
}

function SubmitOnce({ label, className }: { label: string; className: string }) {
  // Désactivé pendant l'envoi : un double clic ne lance pas deux demandes.
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending}>{label}</button>;
}

/** Confirmation du remboursement d'un lot (règle 34). Le nombre d'unités et le montant sont recalculés par le serveur. */
export function RefundForm({ lang, order, label }: { lang: string; order: string; label: string }) {
  return (
    <form action={refundAction}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="order" value={order} />
      <SubmitOnce label={label} className="btn btn-primary" />
    </form>
  );
}

/** Réglages du centre (écran C10) : nom affiché et langue des e-mails, appliqués tout de suite. */
export function CenterSettingsForm({
  lang, locales, values, labels,
}: {
  lang: string;
  locales: { code: string; name: string }[];
  values: { name: string; emailLocale: string };
  labels: { name: string; emailLocale: string; hint: string; save: string; saved: string; errors: Record<string, string> };
}) {
  const [state, action, pending] = useActionState<CenterFormState, FormData>(centerSettingsAction, null);
  const v = { ...values, ...state?.values };
  return (
    <form key={state?.n ?? 0} action={action} className="stack">
      <input type="hidden" name="lang" value={lang} />
      <p className="muted">{labels.hint}</p>
      <div>
        <label className="label" htmlFor="settings-name">{labels.name}</label>
        <input className="field" id="settings-name" name="name" required minLength={2} maxLength={80} defaultValue={v.name} autoComplete="organization" />
      </div>
      <div>
        <label className="label" htmlFor="settings-locale">{labels.emailLocale}</label>
        <select className="field" id="settings-locale" name="emailLocale" defaultValue={v.emailLocale}>
          {locales.map((l) => (<option key={l.code} value={l.code}>{l.name}</option>))}
        </select>
      </div>
      {state?.error && <p className="notice notice-warn" role="alert">{labels.errors[state.error] ?? labels.errors.generic}</p>}
      {!state?.error && state?.values?.saved && <p className="notice" role="status">{labels.saved}</p>}
      <p><button className="btn btn-light" type="submit" disabled={pending}>{labels.save}</button></p>
    </form>
  );
}
