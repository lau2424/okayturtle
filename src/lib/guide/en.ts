import type { GuideTexts } from "./catalog";
import { enA } from "./en-a";
import { enB } from "./en-b";

// Guide articles, in English, split across two files to stay readable.
// Also served to languages without a translation.
export const en: GuideTexts = { ...enA, ...enB };
