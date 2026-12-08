// Mascotte dessinée sur mesure. Aucune bibliothèque d'icônes.
type Mood = "wave" | "happy" | "sad" | "think";

export function Turtle({ mood = "wave", className = "", title }: { mood?: Mood; className?: string; title?: string }) {
  const navy = "#213E6D";
  const mouth =
    mood === "sad" ? "M150 96 q8 -7 16 0" : mood === "think" ? "M151 95 h13" : "M149 92 q9 9 18 0";
  return (
    <svg viewBox="0 0 200 160" className={className} role={title ? "img" : "presentation"} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* bulles */}
      <g fill="none" stroke="#6491C9" strokeWidth="3">
        <circle cx="178" cy="34" r="7" />
        <circle cx="190" cy="16" r="4" />
        {mood === "happy" && <circle cx="166" cy="14" r="5" />}
      </g>
      {/* nageoires arrière */}
      <path d="M44 112 q-22 6 -26 24 q20 4 36 -10z" fill="#6491C9" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      <path d="M96 128 q2 20 20 24 q8 -16 -4 -28z" fill="#6491C9" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      {/* nageoire avant : levée pour saluer */}
      {mood === "wave" || mood === "happy" ? (
        <path d="M122 70 q10 -34 34 -40 q6 22 -14 46z" fill="#6491C9" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      ) : (
        <path d="M118 112 q18 22 40 18 q-2 -22 -26 -30z" fill="#6491C9" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      )}
      {/* tête */}
      <path d="M128 92 q4 -26 30 -26 q26 0 26 24 q0 22 -26 22 q-18 0 -30 -8z" fill="#CBE0F4" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      {/* carapace */}
      <path d="M22 108 q2 -62 60 -62 q58 0 60 62 q-60 22 -120 0z" fill="#F38B4D" stroke={navy} strokeWidth="4" strokeLinejoin="round" />
      <path d="M22 108 q60 22 120 0" fill="none" stroke={navy} strokeWidth="4" />
      <g fill="#D25C46" stroke={navy} strokeWidth="3" strokeLinejoin="round">
        <path d="M82 58 l16 10 l-2 18 l-14 8 l-14 -8 l-2 -18z" />
        <path d="M48 76 l12 -6 l8 14 l-8 14 l-14 -4z" />
        <path d="M116 76 l-12 -6 l-8 14 l8 14 l14 -4z" />
      </g>
      {/* visage */}
      {mood === "happy" ? (
        <path d="M160 82 q5 -7 10 0" fill="none" stroke={navy} strokeWidth="4" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="165" cy="82" r="5" fill={navy} />
          <circle cx="167" cy="80" r="1.6" fill="#fff" />
        </>
      )}
      {mood === "sad" && <path d="M158 72 l12 4" stroke={navy} strokeWidth="3.5" strokeLinecap="round" />}
      <path d={mouth} fill="none" stroke={navy} strokeWidth="4" strokeLinecap="round" />
      <circle cx="176" cy="94" r="4" fill="#F8C8B1" />
    </svg>
  );
}
