import { describe, expect, it } from "vitest";
import { isPassed, percent } from "../src/lib/scoring";
import { fill } from "../src/lib/fill";
import { EXAM_QUESTIONS, splitExamQuestions } from "../src/lib/exam-format";
import { dirOf, isLocale, pickLocale, uiLocale } from "../src/lib/i18n/config";
import { canonicalEmail } from "../src/lib/canonical-email";
import { effectiveStart, newAccessWindow } from "../src/lib/access-window";
import { parseInviteList } from "../src/lib/invite-list";
import { nextTargetPath, parseNextTarget } from "../src/lib/next-cookie";
import { isPackSize, packTotalCents, unitPriceCents, unitsExpireAt, type PackSize } from "../src/lib/center-offers";
import { mockQuestions } from "../scripts/mock-questions";
import { robotsDisallow } from "../src/lib/robots-rules";
import { GUIDE_SLUGS } from "../src/lib/guide/catalog";
import { SAMPLES } from "../src/lib/samples";
import { STEPS, UPCOMING } from "../src/lib/news";
import en from "../src/lib/i18n/dictionaries/en.json";
import fr from "../src/lib/i18n/dictionaries/fr.json";

describe("score", () => {
  it("arrondit le pourcentage", () => {
    expect(percent(9, 12)).toBe(75);
    expect(percent(2, 3)).toBe(67);
    expect(percent(0, 0)).toBe(0);
  });
  it("applique le seuil de réussite", () => {
    expect(isPassed(9, 12, 75)).toBe(true);
    expect(isPassed(8, 12, 75)).toBe(false);
  });
});

describe("format de l'examen blanc", () => {
  it("fait 50 questions, à parts égales entre les domaines", () => {
    expect(EXAM_QUESTIONS).toBe(50);
    expect(splitExamQuestions(6)).toEqual([9, 9, 8, 8, 8, 8]);
    expect(splitExamQuestions(7)).toEqual([8, 7, 7, 7, 7, 7, 7]);
    for (const n of [1, 5, 6, 7, 10]) expect(splitExamQuestions(n).reduce((a, b) => a + b, 0)).toBe(50);
    expect(splitExamQuestions(0)).toEqual([]);
  });
});

describe("remplissage des textes", () => {
  it("n'interprète jamais la valeur insérée", () => {
    expect(fill("Centre {center} : {n} accès", { center: "Blue $& Sea $' {n}", n: 3 })).toBe("Centre Blue $& Sea $' {n} : 3 accès");
    expect(fill("{inconnu} reste", {})).toBe("{inconnu} reste");
  });
});

describe("langues", () => {
  it("choisit la langue du navigateur parmi les langues traduites", () => {
    expect(pickLocale("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(pickLocale("sv-SE,sv;q=0.9")).toBe("en");
    // L'arabe n'a pas encore d'interface : on n'y envoie personne d'office, la langue traduite suivante l'emporte.
    expect(pickLocale("en;q=0.5,ar;q=0.9")).toBe("en");
    expect(pickLocale("es-ES,es;q=0.9,fr;q=0.8")).toBe("fr");
    expect(uiLocale("ar")).toBe("en");
    expect(uiLocale("fr")).toBe("fr");
    expect(pickLocale(null)).toBe("en");
  });
  it("rejette une langue inconnue et marque l'arabe de droite à gauche", () => {
    expect(isLocale("xx")).toBe(false);
    expect(dirOf("ar")).toBe("rtl");
    expect(dirOf("ja")).toBe("ltr");
  });
  it("le dictionnaire français couvre toutes les clés anglaises", () => {
    // Parcourt aussi les sous-sections (listes de choix du profil).
    const missing: string[] = [];
    const walk = (a: unknown, b: unknown, path: string) => {
      if (a && typeof a === "object") {
        for (const [k, v] of Object.entries(a)) walk(v, (b as Record<string, unknown> | undefined)?.[k], `${path}.${k}`);
      } else if (!b || typeof b !== "string") missing.push(path);
    };
    walk(en, fr, "");
    expect(missing).toEqual([]);
  });
});

// Tout calcul chiffré est vérifié par un script, pas seulement relu.
describe("questions de démonstration", () => {
  const first = (text: string) => Number(text.replace(",", ".").match(/[\d.]+/)![0]);
  const absolute = (depth: number, units: string) => depth / (units === "metric" ? 10 : 33) + 1;
  const depthOf = (stem: string) => Number(stem.match(/(\d+) (m|ft)\b/)![1]);
  const calc = mockQuestions.filter((q) => q.calc);

  it("chaque question a 4 propositions distinctes dans chaque langue", () => {
    for (const q of mockQuestions) {
      for (const v of q.variants) {
        for (const lang of ["en", "fr"] as const) {
          expect(new Set(v[lang].c).size, v[lang].s).toBe(4);
          expect(v[lang].e.length).toBeGreaterThan(40);
        }
      }
    }
  });

  it("chaque question de calcul existe en métrique et en impérial", () => {
    expect(calc.length).toBe(4);
    for (const q of calc) expect(q.variants.map((v) => v.units).sort()).toEqual(["imperial", "metric"]);
  });

  it("pression absolue", () => {
    for (const v of calc[0].variants) expect(first(v.en.c[0])).toBeCloseTo(absolute(depthOf(v.en.s), v.units), 5);
  });
  it("loi de Boyle : volume en profondeur", () => {
    for (const v of calc[1].variants) {
      const surface = first(v.en.s);
      expect(first(v.en.c[0])).toBeCloseTo(surface / absolute(depthOf(v.en.s), v.units), 5);
    }
  });
  it("consommation en profondeur", () => {
    for (const v of calc[2].variants) {
      const surface = first(v.en.s);
      expect(first(v.en.c[0])).toBeCloseTo(surface * absolute(depthOf(v.en.s), v.units), 5);
    }
  });
  it("pression partielle d'oxygène", () => {
    for (const v of calc[3].variants) expect(first(v.en.c[0])).toBeCloseTo(0.21 * absolute(depthOf(v.en.s), v.units), 5);
  });
  it("les valeurs françaises sont identiques aux valeurs anglaises", () => {
    for (const q of calc) for (const v of q.variants) for (let i = 0; i < 4; i++) expect(first(v.fr.c[i])).toBe(first(v.en.c[i]));
  });
  it("aucune mauvaise réponse n'est numériquement égale à la bonne", () => {
    for (const q of calc) for (const v of q.variants) for (let i = 1; i < 4; i++) expect(first(v.en.c[i])).not.toBe(first(v.en.c[0]));
  });
});

describe("adresse canonique", () => {
  it("retire les alias et normalise Gmail", () => {
    expect(canonicalEmail("Jean.Dupont+promo@Gmail.com")).toBe("jeandupont@gmail.com");
    expect(canonicalEmail("a.b+x@googlemail.com")).toBe("ab@gmail.com");
    expect(canonicalEmail("jean.dupont+1@example.org")).toBe("jean.dupont@example.org");
    expect(canonicalEmail(" Plongeur@Example.org ")).toBe("plongeur@example.org");
  });
});

describe("fenêtre d'accès", () => {
  const now = new Date("2026-12-09T10:00:00Z");
  const day = 86_400_000;
  const at = (days: number) => new Date(now.getTime() + days * day);

  it("sans accès en cours : 30 jours à partir de maintenant", () => {
    expect(newAccessWindow(now, "divemaster", [], 30)).toEqual({ startsAt: now, endsAt: at(30) });
  });
  it("même palier en cours : les jours s'ajoutent à sa fin", () => {
    expect(newAccessWindow(now, "divemaster", [{ tier: "divemaster", endsAt: at(10) }], 30).endsAt).toEqual(at(40));
  });
  it("Divemaster pendant un accès moniteur : commence à la fin du moniteur", () => {
    expect(newAccessWindow(now, "divemaster", [{ tier: "instructor", endsAt: at(20) }], 30).endsAt).toEqual(at(50));
  });
  it("moniteur pendant un accès Divemaster : commence maintenant", () => {
    expect(newAccessWindow(now, "instructor", [{ tier: "divemaster", endsAt: at(20) }], 30).endsAt).toEqual(at(30));
  });
  it("prend la fin la plus tardive parmi les accès qui couvrent le palier", () => {
    const existing = [{ tier: "divemaster", endsAt: at(5) }, { tier: "instructor", endsAt: at(12) }, { tier: "divemaster", endsAt: at(8) }];
    expect(newAccessWindow(now, "divemaster", existing, 30).endsAt).toEqual(at(42));
  });
  it("ignore un accès déjà terminé", () => {
    expect(newAccessWindow(now, "divemaster", [{ tier: "divemaster", endsAt: at(-3) }], 30).endsAt).toEqual(at(30));
  });
});

describe("grille des lots des centres", () => {
  it("correspond au tableau de docs/21 (hors taxe)", () => {
    const expected: Record<string, [number, number][]> = {
      divemaster: [[1, 1900], [10, 1615], [30, 1425], [50, 1330], [100, 1140]],
      instructor: [[1, 2900], [10, 2465], [30, 2175], [50, 2030], [100, 1740]],
    };
    for (const tier of ["divemaster", "instructor"] as const) {
      for (const [size, unit] of expected[tier]) expect(unitPriceCents(tier, size as PackSize)).toBe(unit);
    }
    expect(packTotalCents("divemaster", 100)).toBe(114000);
    expect(packTotalCents("instructor", 50)).toBe(101500);
  });
  it("refuse une taille de lot hors liste", () => {
    expect(isPackSize(10)).toBe(true);
    expect(isPackSize(20)).toBe(false);
    expect(isPackSize(0)).toBe(false);
  });
  it("les unités expirent 12 mois après le paiement", () => {
    expect(unitsExpireAt(new Date("2026-12-09T10:00:00Z")).toISOString()).toBe("2027-12-09T10:00:00.000Z");
    // 29 février : ramené au 28 février de l'année suivante.
    expect(unitsExpireAt(new Date("2028-02-29T08:00:00Z")).toISOString()).toBe("2029-02-28T08:00:00.000Z");
    expect(unitsExpireAt(new Date("2027-01-31T00:00:00Z")).toISOString()).toBe("2028-01-31T00:00:00.000Z");
  });
});

describe("liste d'invitations", () => {
  it("garde les adresses valides, une par ligne ou séparées par virgule", () => {
    const r = parseInviteList("Anna@Example.org\nbob@example.org, carl@example.org;\n\n", "gerant@centre.test");
    expect(r.valid.map((v) => v.email)).toEqual(["anna@example.org", "bob@example.org", "carl@example.org"]);
    expect(r.rejected).toEqual([]);
    expect(r.tooMany).toBe(false);
  });
  it("écarte adresses invalides, doublons (alias compris) et l'adresse du gérant", () => {
    const r = parseInviteList("pas-une-adresse\njean.dupont@gmail.com\njeandupont+plongee@gmail.com\nGerant+x@centre.test", "gerant@centre.test");
    expect(r.valid.map((v) => v.email)).toEqual(["jean.dupont@gmail.com"]);
    expect(r.rejected).toEqual([
      { email: "pas-une-adresse", reason: "invalid" },
      { email: "jeandupont+plongee@gmail.com", reason: "duplicate" },
      { email: "gerant+x@centre.test", reason: "self" },
    ]);
  });
  it("signale plus de 100 adresses", () => {
    const many = Array.from({ length: 101 }, (_, i) => `eleve${i}@example.org`).join("\n");
    expect(parseInviteList(many, "g@c.test").tooMany).toBe(true);
  });
});

describe("destination après connexion", () => {
  it("n'accepte que des formes fixes", () => {
    expect(parseNextTarget("center")).toEqual({ kind: "center" });
    expect(parseNextTarget("invite:abcdefghijklmnop1234")).toEqual({ kind: "invite", id: "abcdefghijklmnop1234" });
    expect(parseNextTarget("invite:../../evil")).toBeNull();
    expect(parseNextTarget("https://evil.test")).toBeNull();
    expect(parseNextTarget(undefined)).toBeNull();
    expect(nextTargetPath({ kind: "invite", id: "abcdefghijklmnop1234" }, "fr")).toBe("/fr/invite?id=abcdefghijklmnop1234");
  });
});

describe("début effectif d'un droit", () => {
  const d = (s: string) => new Date(s + "T00:00:00Z");
  it("droit ouvert sans accès en cours : commence à l'ouverture", () => {
    expect(effectiveStart(d("2026-12-09"), d("2027-01-08"), 30)).toEqual(d("2026-12-09"));
  });
  it("Divemaster offert pendant un moniteur jusqu'au 7 janvier : commence le 7 janvier", () => {
    expect(effectiveStart(d("2026-12-09"), d("2027-02-06"), 30)).toEqual(d("2027-01-07"));
  });
});

describe("robots.txt", () => {
  // Même lecture que les moteurs de recherche : préfixe, « * » couvre toute suite de caractères, « $ » marque la fin.
  const blocked = (path: string) =>
    robotsDisallow().some((rule) => new RegExp("^" + rule.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*").replace(/\\\$$/, "$")).test(path));

  it("laisse passer toutes les pages publiques, dont chaque article du guide", () => {
    const pages = ["", "/start", "/start/padi", "/start/padi/divemaster", "/start/ffessm/instructor", "/sample-questions", "/news", "/pricing", "/center", "/login", "/guide", "/legal/terms", "/legal/centers", ...GUIDE_SLUGS.map((s) => `/guide/${s}`)];
    for (const lang of ["en", "fr"]) for (const page of pages) expect(blocked(`/${lang}${page}`), `/${lang}${page}`).toBe(false);
  });

  it("bloque les pages privées dans toutes les langues", () => {
    for (const lang of ["en", "fr", "ar"]) {
      for (const page of ["/dashboard", "/account", "/history", "/exam", "/practice", "/attempt/abc", "/checkout/return", "/login/verify", "/center/buy", "/invite", "/welcome"]) {
        expect(blocked(`/${lang}${page}`), `/${lang}${page}`).toBe(true);
      }
    }
    expect(blocked("/admin")).toBe(true);
    expect(blocked("/api/cron/hourly")).toBe(true);
  });
});

describe("questions d'exemple", () => {
  it("dix questions, chaque domaine de théorie représenté", () => {
    expect(SAMPLES).toHaveLength(10);
    expect(new Set(SAMPLES.map((s) => s.domain))).toEqual(new Set(["physics", "physiology", "decompression", "equipment", "environment", "skills"]));
  });

  it("quatre propositions distinctes, énoncé et explication dans les deux langues", () => {
    for (const [i, sample] of SAMPLES.entries()) {
      expect([0, 1, 2, 3], `question ${i + 1}`).toContain(sample.answer);
      for (const lang of ["fr", "en"] as const) {
        const q = sample[lang];
        expect(q.choices, `question ${i + 1} ${lang}`).toHaveLength(4);
        expect(new Set(q.choices).size, `question ${i + 1} ${lang}`).toBe(4);
        expect(q.stem.trim().length, `question ${i + 1} ${lang}`).toBeGreaterThan(20);
        expect(q.explanation.trim().length, `question ${i + 1} ${lang}`).toBeGreaterThan(40);
      }
    }
  });

  it("la bonne réponse n'est pas toujours à la même place", () => {
    expect(new Set(SAMPLES.map((s) => s.answer)).size).toBe(4);
  });

  it("calculs : la bonne réponse est celle du calcul", () => {
    const good = (i: number) => SAMPLES[i].fr.choices[SAMPLES[i].answer];
    // Réserve de 40 min à 10 m (2 bar), ramenée à 30 m (4 bar).
    expect(good(1)).toBe(`${(40 * 2) / 4} min`);
    // Objet de 200 kg qui déplace 100 L d'eau de mer.
    expect(good(2)).toBe(`${200 - 100 * 1.03} kg`);
    // Nitrox 40 à 1,4 bar.
    expect(good(5)).toBe(`${Math.round((1.4 / 0.4 - 1) * 10)} m`);
  });
});

describe("nouveautés", () => {
  it("étapes : français et anglais alignés, aucun texte vide, gras bien fermé", () => {
    expect(STEPS.length).toBeGreaterThan(0);
    expect(new Set(STEPS.map((s) => s.fr.title)).size).toBe(STEPS.length);
    for (const step of STEPS) {
      expect(step.en.items.length, step.fr.title).toBe(step.fr.items.length);
      for (const text of [step.fr.title, step.en.title, ...step.fr.items, ...step.en.items]) {
        expect(text.trim(), step.fr.title).not.toBe("");
        expect((text.match(/\*\*/g) ?? []).length % 2, text.slice(0, 40)).toBe(0);
      }
    }
  });

  it("à venir : titre et texte dans les deux langues", () => {
    expect(UPCOMING.length).toBeGreaterThan(0);
    for (const u of UPCOMING) for (const text of [u.fr.title, u.fr.text, u.en.title, u.en.text]) expect(text.trim()).not.toBe("");
  });
});
