"use client";

import { usePathname } from "next/navigation";
import { locales, localeNames, type Locale } from "@/lib/i18n/config";

export function LangSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname() || `/${current}`;
  const rest = pathname.split("/").slice(2).join("/");
  return (
    <details className="relative">
      <summary className="btn btn-light btn-sm list-none cursor-pointer" aria-label={label}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3q-5 9 0 18M12 3q5 9 0 18" />
        </svg>
        <span className="uppercase">{current}</span>
      </summary>
      <ul className="absolute end-0 z-20 mt-2 w-44 card card-flat p-2 text-base">
        {locales.map((l) => (
          <li key={l}>
            {/* Lien plein : la langue fait partie de l'URL, la page est rechargée dans la nouvelle langue. */}
            <a
              href={`/${l}${rest ? `/${rest}` : ""}`}
              lang={l}
              className={`block rounded-xl px-3 py-1.5 hover:bg-sky ${l === current ? "font-bold bg-sky" : ""}`}
            >
              {localeNames[l]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
