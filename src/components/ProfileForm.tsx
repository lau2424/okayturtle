"use client";

import { useActionState } from "react";
import { saveProfileAction, skipProfileAction, type FormState } from "@/app/actions";
import { AGE_RANGES, DIVE_COUNTS, GOALS, REFERRALS } from "@/lib/profile";

export type ProfileValues = {
  firstName: string; ageRange: string; country: string; examMonth: string; trainingCenter: string;
  referral: string; diveCount: string; goal: string; marketing: boolean;
};
export type ProfileLabels = {
  firstName: string; ageRange: string; country: string; examMonth: string; trainingCenter: string; referral: string; diveCount: string; goal: string;
  choose: string; marketing: string; optional: string; save: string; skip: string; error: string;
  referrals: Record<string, string>; goals: Record<string, string>; dives: Record<string, string>;
};

export function ProfileForm({ lang, mode, values, countries, l }: {
  lang: string; mode: "welcome" | "account"; values: ProfileValues; countries: { code: string; name: string }[]; l: ProfileLabels;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfileAction, null);
  return (
    <div className="stack">
      <form action={action} className="stack">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="mode" value={mode} />
        <p className="text-sm muted">{l.optional}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="pf-first">{l.firstName}</label>
            <input className="field" id="pf-first" name="firstName" defaultValue={values.firstName} maxLength={60} autoComplete="given-name" />
          </div>
          <div>
            <label className="label" htmlFor="pf-age">{l.ageRange}</label>
            <select className="field" id="pf-age" name="ageRange" defaultValue={values.ageRange}>
              <option value="">{l.choose}</option>
              {AGE_RANGES.map((a) => (<option key={a} value={a}>{a}</option>))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-country">{l.country}</label>
            <select className="field" id="pf-country" name="country" defaultValue={values.country} autoComplete="country">
              <option value="">{l.choose}</option>
              {countries.map((c) => (<option key={c.code} value={c.code}>{c.name}</option>))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-exam">{l.examMonth}</label>
            <input className="field" id="pf-exam" name="examMonth" type="month" defaultValue={values.examMonth} dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="pf-dives">{l.diveCount}</label>
            <select className="field" id="pf-dives" name="diveCount" defaultValue={values.diveCount}>
              <option value="">{l.choose}</option>
              {DIVE_COUNTS.map((d) => (<option key={d} value={d}>{l.dives[d] ?? d}</option>))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-goal">{l.goal}</label>
            <select className="field" id="pf-goal" name="goal" defaultValue={values.goal}>
              <option value="">{l.choose}</option>
              {GOALS.map((g) => (<option key={g} value={g}>{l.goals[g] ?? g}</option>))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-center">{l.trainingCenter}</label>
            <input className="field" id="pf-center" name="trainingCenter" defaultValue={values.trainingCenter} maxLength={120} autoComplete="organization" />
          </div>
          <div>
            <label className="label" htmlFor="pf-ref">{l.referral}</label>
            <select className="field" id="pf-ref" name="referral" defaultValue={values.referral}>
              <option value="">{l.choose}</option>
              {REFERRALS.map((r) => (<option key={r} value={r}>{l.referrals[r] ?? r}</option>))}
            </select>
          </div>
        </div>
        {/* Jamais cochée d'avance : l'accord doit venir du candidat. */}
        <label className="flex items-start gap-2" htmlFor="pf-marketing">
          <input id="pf-marketing" type="checkbox" name="marketing" defaultChecked={values.marketing} className="mt-1 w-5 h-5 flex-none accent-[#213E6D]" />
          <span>{l.marketing}</span>
        </label>
        {state?.error && <p className="notice notice-warn" role="alert">{l.error}</p>}
        <button className="btn btn-primary" type="submit" disabled={pending}>{l.save}</button>
      </form>
      {mode === "welcome" && (
        <form action={skipProfileAction}>
          <input type="hidden" name="lang" value={lang} />
          <button className="btn btn-light btn-block" type="submit">{l.skip}</button>
        </form>
      )}
    </div>
  );
}
