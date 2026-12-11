import type { GuideTexts } from "./catalog";
import { enA } from "./en-a";
import { enB } from "./en-b";
import { enC } from "./en-c";

// Guide articles, in English, split across three files to stay readable.
// Also served to languages without a translation.
export const en: GuideTexts = { ...enA, ...enB, ...enC };
