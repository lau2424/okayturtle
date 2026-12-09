import type { GuideTexts } from "./catalog";
import { frA } from "./fr-a";
import { frB } from "./fr-b";

// Articles du guide, en français, répartis en deux fichiers pour rester lisibles.
export const fr: GuideTexts = { ...frA, ...frB };
