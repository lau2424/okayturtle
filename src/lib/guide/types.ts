import type { StaticImageData } from "next/image";

/**
 * Bloc d'un article du guide. Le texte accepte un seul balisage : **gras**.
 * Les articles sont du contenu éditorial écrit dans le code, jamais saisi par un utilisateur.
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "tip"; title: string; text: string }
  | { type: "calc"; title: string; lines: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "cta"; title: string; text: string };

export type GuideImageKey =
  | "method"
  | "federations"
  | "rec-tec"
  | "guide"
  | "instructor"
  | "physics"
  | "physiology"
  | "nitrox"
  | "calculations"
  | "exam-day";

export type GuideImage = {
  src: StaticImageData;
  author: string;
  license: string;
  licenseUrl: string | null;
  sourceUrl: string;
};

export type ArticleText = {
  title: string;
  /** Une phrase : carte de la liste, description pour les moteurs de recherche. */
  excerpt: string;
  category: string;
  imageAlt: string;
  blocks: Block[];
};

export type Article = ArticleText & {
  slug: string;
  /** Temps de lecture, calculé sur le nombre de mots. */
  minutes: number;
  image: GuideImage;
};
