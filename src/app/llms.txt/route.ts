import { appUrl } from "@/lib/config";
import { getArticles } from "@/lib/guide";

// Rendu à la demande : l'adresse du site vient de l'environnement du serveur, pas de celui du build.
export const dynamic = "force-dynamic";

// Présentation du site pour les assistants et moteurs de recherche à base d'IA (convention llms.txt).
export function GET() {
  const base = appUrl();
  const list = (lang: "en" | "fr") => getArticles(lang).map((a) => `- [${a.title}](${base}/${lang}/guide/${a.slug}): ${a.excerpt}`).join("\n");
  const body = `# Okay Turtle

> Practice questions and timed mock exams for the theory exams of professional diving levels (Divemaster, dive leader, instructor), matched to the candidate's agency and level. Available in English and French. Okay Turtle is an independent training tool: it is not affiliated with or endorsed by any diving agency.

## Main pages

- [Home](${base}/en): what the tool does and how it works
- [Choose your agency and level](${base}/en/start): exam format for each level
- [Sample questions](${base}/en/sample-questions): ten practice questions with explained answers, no account needed
- [What's new](${base}/en/news): released features and roadmap
- [Pricing](${base}/en/pricing): free questions, then one payment for 30 days, no subscription
- [For dive centers](${base}/en/center): access passes for a center's students

## Free guide to pro diving theory (English)

${list("en")}

## Guide gratuit de la théorie de plongée pro (français)

${list("fr")}
`;
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
