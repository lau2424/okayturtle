// Pictogrammes marins dessinés sur mesure : trait rond de 2,5 sur une grille de 24.
import type { ReactNode } from "react";

function Svg({ children, className = "w-6 h-6", flip = false }: { children: ReactNode; className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className}${flip ? " rtl:-scale-x-100" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
type P = { className?: string };

export const IconBubbles = (p: P) => (<Svg {...p}><circle cx="8" cy="15" r="5" /><circle cx="17" cy="8" r="3" /><circle cx="18.5" cy="18.5" r="1.6" /></Svg>);
export const IconMask = (p: P) => (<Svg {...p}><path d="M3 9q0-3 3-3h12q3 0 3 3v3q0 4-4 4h-1.5l-2.5-3-2.5 3H8q-5 0-5-4z" /><path d="M19 6V3" /></Svg>);
export const IconTank = (p: P) => (<Svg {...p}><path d="M8 9q0-3 4-3t4 3v10q0 2-2 2h-4q-2 0-2-2z" /><path d="M10 6V3h4v3M8 13h8" /></Svg>);
export const IconGauge = (p: P) => (<Svg {...p}><circle cx="12" cy="13" r="8" /><path d="M12 13l4-4M12 5v1.5M5 13h1.5M17.5 13H19" /></Svg>);
export const IconClock = (p: P) => (<Svg {...p}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></Svg>);
export const IconCheck = (p: P) => (<Svg {...p}><path d="M4 13q3 2 5 6q4-9 11-14" /></Svg>);
export const IconCross = (p: P) => (<Svg {...p}><path d="M6 6q6 5 12 12M18 6q-7 6-12 12" /></Svg>);
export const IconFlag = (p: P) => (<Svg {...p}><path d="M5 21V4M5 5q4-2 7 0t7 0v8q-4 2-7 0t-7 0" /></Svg>);
export const IconChart = (p: P) => (<Svg {...p}><path d="M4 20h16M7 20v-6M12 20V6M17 20v-9" /></Svg>);
export const IconFin = (p: P) => (<Svg {...p}><path d="M6 3q5 2 6 7l6 8q-1 3-4 3l-6-8Q5 10 6 3zM9 12l5-2" /></Svg>);
export const IconWave = (p: P) => (<Svg {...p}><path d="M2 9q3-4 6 0t6 0t6 0M2 16q3-4 6 0t6 0t6 0" /></Svg>);
export const IconArrow = (p: P) => (<Svg {...p} flip><path d="M4 12h15M13 6q3 4 6 6q-3 2-6 6" /></Svg>);
export const IconBack = (p: P) => (<Svg {...p} flip><path d="M20 12H5M11 6q-3 4-6 6q3 2 6 6" /></Svg>);
export const IconRepeat = (p: P) => (<Svg {...p}><path d="M4 11q1-6 8-6q5 0 7 4M20 4v5h-5M20 13q-1 6-8 6q-5 0-7-4M4 20v-5h5" /></Svg>);
export const IconGlobe = (p: P) => (<Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3q-5 9 0 18M12 3q5 9 0 18" /></Svg>);
export const IconLock = (p: P) => (<Svg {...p}><path d="M6 11h12v8q0 2-2 2H8q-2 0-2-2zM9 11V8q0-4 3-4t3 4v3" /></Svg>);
export const IconShell = (p: P) => (<Svg {...p}><path d="M12 20q-9-2-9-10q0-5 5-6q2 2 4 2t4-2q5 1 5 6q0 8-9 10zM12 20V8M8 18l-2-9M16 18l2-9" /></Svg>);

export function WaveDivider({ className = "wave" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0 30q75-45 150 0t150 0t150 0t150 0t150 0t150 0t150 0t150 0V60H0z" fill="currentColor" />
    </svg>
  );
}
