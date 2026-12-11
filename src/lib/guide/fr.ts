import type { GuideTexts } from "./catalog";
import { frA } from "./fr-a";
import { frB } from "./fr-b";
import { frC } from "./fr-c";

// Articles du guide, en français, répartis en trois fichiers pour rester lisibles.
export const fr: GuideTexts = { ...frA, ...frB, ...frC };
