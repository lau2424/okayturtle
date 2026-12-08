"use client";

import { useSyncExternalStore } from "react";

function format(iso: string, lang: string, time: boolean, timeZone?: string): string {
  return new Intl.DateTimeFormat(lang, time ? { dateStyle: "medium", timeStyle: "short", timeZone } : { dateStyle: "medium", timeZone }).format(new Date(iso));
}

const subscribe = () => () => {};

/**
 * Date affichée dans le fuseau horaire de l'appareil.
 * Le serveur rend l'heure en UTC, puis le navigateur la remplace par l'heure locale.
 */
export function LocalTime({ iso, lang, time = false }: { iso: string; lang: string; time?: boolean }) {
  const text = useSyncExternalStore(
    subscribe,
    () => format(iso, lang, time),
    () => format(iso, lang, time, "UTC"),
  );
  return <time dateTime={iso}>{text}</time>;
}
