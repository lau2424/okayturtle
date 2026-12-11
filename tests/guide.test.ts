import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ARTICLES, GUIDE_SLUGS, IMAGE_CREDITS, readingMinutes } from "../src/lib/guide/catalog";
import type { ArticleText, Block } from "../src/lib/guide/types";
import { fr } from "../src/lib/guide/fr";
import { en } from "../src/lib/guide/en";

// Contenu du guide : les deux langues doivent rester alignées, chaque article complet,
// chaque photo présente et créditée.

const langs = { fr, en } as const;

/** Tous les textes d'un bloc, pour les contrôles de forme. */
function texts(b: Block): string[] {
  switch (b.type) {
    case "ul":
    case "ol":
      return b.items;
    case "calc":
      return [b.title, ...b.lines];
    case "table":
      // La case en haut à gauche d'un tableau comparatif peut rester vide.
      return [...b.head.slice(1), ...b.rows.flat()];
    case "tip":
    case "cta":
      return [b.title, b.text];
    default:
      return [b.text];
  }
}

function allTexts(a: ArticleText): string[] {
  return [a.title, a.excerpt, a.category, a.imageAlt, ...a.blocks.flatMap(texts)];
}

describe("guide : catalogue", () => {
  it("quatorze articles, slugs uniques et au format d'URL", () => {
    expect(GUIDE_SLUGS).toHaveLength(14);
    expect(new Set(GUIDE_SLUGS).size).toBe(14);
    for (const slug of GUIDE_SLUGS) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("chaque photo du catalogue existe sur le disque et sert à un article", () => {
    const used = new Set(ARTICLES.map((a) => a.image));
    for (const key of Object.keys(IMAGE_CREDITS)) {
      expect(existsSync(join(__dirname, "../src/lib/guide/images", `${key}.jpg`)), key).toBe(true);
      expect(used.has(key as (typeof ARTICLES)[number]["image"]), key).toBe(true);
    }
  });

  it("chaque photo a un auteur, une source Wikimedia et, hors domaine public, le lien de sa licence", () => {
    for (const [key, c] of Object.entries(IMAGE_CREDITS)) {
      expect(c.author.trim(), key).not.toBe("");
      expect(c.sourceUrl, key).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      if (c.license === "Public domain") expect(c.licenseUrl, key).toBeNull();
      else {
        expect(c.license, key).toMatch(/^CC BY(-SA)? \d\.\d$/);
        expect(c.licenseUrl, key).toMatch(/^https:\/\/creativecommons\.org\/licenses\/by(-sa)?\/\d\.\d\/$/);
      }
    }
  });
});

describe("guide : articles", () => {
  for (const [lang, set] of Object.entries(langs)) {
    it(`${lang} : un texte pour chaque article du catalogue, et rien de plus`, () => {
      expect(Object.keys(set).sort()).toEqual([...GUIDE_SLUGS].sort());
    });

    it(`${lang} : chaque article est complet`, () => {
      for (const slug of GUIDE_SLUGS) {
        const a = set[slug as keyof typeof set];
        expect(a.title.length, slug).toBeGreaterThan(10);
        // Description pour les moteurs de recherche : une ou deux phrases.
        expect(a.excerpt.length, slug).toBeGreaterThan(60);
        expect(a.excerpt.length, slug).toBeLessThanOrEqual(320);
        expect(a.blocks.filter((b) => b.type === "h2").length, slug).toBeGreaterThanOrEqual(3);
        // L'article se termine par l'encadré qui mène à l'inscription gratuite.
        expect(a.blocks.at(-1)?.type, slug).toBe("cta");
        expect(readingMinutes(a), slug).toBeGreaterThanOrEqual(3);
        expect(readingMinutes(a), slug).toBeLessThanOrEqual(15);
      }
    });

    it(`${lang} : aucun texte vide, pas de balise HTML`, () => {
      for (const slug of GUIDE_SLUGS) {
        for (const text of allTexts(set[slug as keyof typeof set])) {
          expect(text.trim(), slug).not.toBe("");
          expect(text, slug).not.toMatch(/<[a-z/]/i);
        }
      }
    });

    it(`${lang} : gras bien fermé dans les textes mis en forme`, () => {
      // Seuls paragraphes, listes et encadrés interprètent **gras** ; tableaux et calculs sont affichés tels quels
      // (« DTSA*** » y est un nom de niveau).
      for (const slug of GUIDE_SLUGS) {
        for (const b of set[slug as keyof typeof set].blocks) {
          const inline = b.type === "p" ? [b.text] : b.type === "ul" || b.type === "ol" ? b.items : b.type === "tip" ? [b.text] : [];
          for (const text of inline) expect((text.match(/\*\*/g) ?? []).length % 2, `${slug} : ${text.slice(0, 60)}`).toBe(0);
        }
      }
    });

    it(`${lang} : tableaux réguliers (même nombre de cellules que d'en-têtes)`, () => {
      for (const slug of GUIDE_SLUGS) {
        for (const b of set[slug as keyof typeof set].blocks) {
          if (b.type !== "table") continue;
          for (const row of b.rows) expect(row.length, `${slug} : ${row[0]}`).toBe(b.head.length);
        }
      }
    });
  }

  it("français et anglais ont la même structure, bloc par bloc", () => {
    for (const slug of GUIDE_SLUGS) {
      const f = fr[slug as keyof typeof fr].blocks;
      const e = en[slug as keyof typeof en].blocks;
      expect(e.map((b) => b.type), slug).toEqual(f.map((b) => b.type));
      f.forEach((b, i) => {
        const o = e[i];
        if ((b.type === "ul" || b.type === "ol") && o.type === b.type) expect(o.items.length, `${slug} bloc ${i}`).toBe(b.items.length);
        if (b.type === "calc" && o.type === "calc") expect(o.lines.length, `${slug} bloc ${i}`).toBe(b.lines.length);
        if (b.type === "table" && o.type === "table") {
          expect(o.head.length, `${slug} bloc ${i}`).toBe(b.head.length);
          expect(o.rows.length, `${slug} bloc ${i}`).toBe(b.rows.length);
        }
      });
    }
  });
});

describe("guide : valeurs des exemples", () => {
  // Les exemples chiffrés des articles, recalculés ici : une faute de frappe dans un article ferait échouer le test.
  const pabs = (depth: number) => 1 + depth / 10;
  const has = (slug: keyof typeof fr, needle: string) => JSON.stringify(fr[slug]).includes(needle);

  it("physique : Boyle, Dalton, Charles", () => {
    expect(6 / pabs(30)).toBe(1.5);
    expect(+(pabs(40) * 0.21).toFixed(2)).toBe(1.05);
    expect(Math.round(200 * 293 / 313)).toBe(187);
    expect(has("diving-physics", "≈ 187 bar")).toBe(true);
  });

  it("nitrox : profondeurs maximales du tableau, arrondies vers le bas", () => {
    const mod = (fo2: number, ppo2: number) => Math.floor(+((ppo2 / fo2 - 1) * 10).toFixed(6));
    const expected: [number, number, number][] = [[0.21, 56, 66], [0.28, 40, 47], [0.32, 33, 40], [0.36, 28, 34], [0.4, 25, 30]];
    for (const [fo2, at14, at16] of expected) {
      expect(mod(fo2, 1.4), `FO2 ${fo2} à 1,4`).toBe(at14);
      expect(mod(fo2, 1.6), `FO2 ${fo2} à 1,6`).toBe(at16);
    }
    const ead = ((1 - 0.32) * (30 + 10)) / 0.79 - 10;
    expect(+ead.toFixed(1)).toBe(24.4);
  });

  it("calculs : autonomie, consommation réelle, tampon", () => {
    expect(((200 - 50) * 12) / (20 * pabs(30))).toBe(22.5);
    expect(+((((200 - 90) * 15) / 40) / pabs(20)).toFixed(1)).toBe(13.8);
    // Tampon de 50 L à 300 bar, bouteilles vides de 12 L à 200 bar.
    let gas = 50 * 300;
    let full = 0;
    while ((gas - 12 * 200) / 50 >= 200) { gas -= 12 * 200; full++; }
    expect(full).toBe(2);
    expect(Math.floor(gas / 62)).toBe(164);
    expect(has("exam-calculations", "2 bouteilles pleines")).toBe(true);
  });

  it("Boyle-Mariotte : les six exercices", () => {
    expect((8 * 1) / pabs(30)).toBe(2);
    expect((6 * pabs(20)) / 1).toBe(18);
    expect((40 * pabs(30)) / pabs(10)).toBe(80);
    expect((60 * pabs(20)) / 12).toBe(15);
    expect(Math.floor(((200 - 50) * 15) / (18 * pabs(25)))).toBe(35);
    expect(100 - 100 / pabs(15)).toBe(60);
    expect(has("boyles-law-exercises", "35,7 min")).toBe(true);
  });

  it("consommation : mesure, autonomie, réserve pour remonter à deux", () => {
    expect(+((((180 - 140) * 12) / 10) / pabs(15)).toFixed(1)).toBe(19.2);
    expect(((200 - 50) * 15) / (20 * pabs(20))).toBe(37.5);
    const reserve = 60 * pabs(30) * 1 + 60 * 2.5 * 3 + 60 * pabs(5) * 3;
    expect(reserve).toBe(960);
    expect(reserve / 12).toBe(80);
    expect(has("air-consumption", "80 bar")).toBe(true);
  });
});
