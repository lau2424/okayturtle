// Import de questions depuis un fichier JSON (format décrit dans docs/06-generation-questions.md).
//
//   npm run questions:import -- chemin/lot.json            contrôle seul, rien n'est écrit
//   npm run questions:import -- chemin/lot.json --apply    écrit en base
//   npm run questions:import -- chemin/lot.json --apply --validated    écrit en base, directement en « validé »
//
// Une question dont la clé est déjà en base est ignorée, quel que soit son statut : seules les absentes sont ajoutées.
// Sans --validated, les questions arrivent en « brouillon » : elles ne sont servies qu'après validation dans l'admin.
// Avec --validated, elles sont servies tout de suite, sans relecture ; l'import est noté dans le journal d'audit.
// Convention : la première proposition de chaque liste est la bonne réponse.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import * as schema from "../src/lib/db/schema";
import { locales } from "../src/lib/i18n/config";
import { DOMAINS, FEDERATIONS, TIERS, ensureReference, pid } from "./reference-data";

const text = z.object({
  stem: z.string().trim().min(10).max(2000),
  choices: z.array(z.string().trim().min(1).max(600)).length(4),
  explanation: z.string().trim().min(20).max(4000),
});
const variant = z.object({
  units: z.enum(["any", "metric", "imperial"]),
  texts: z.partialRecord(z.enum(locales), text).refine((t) => "en" in t, "le texte anglais est obligatoire"),
});
const question = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9._-]{2,80}$/),
  // Famille : même valeur pour toutes les formulations d'une même connaissance (une séance n'en sert qu'une).
  family: z.string().regex(/^[a-z0-9][a-z0-9._-]{2,80}$/).optional(),
  domain: z.enum(DOMAINS.map((d) => d[0]) as [string, ...string[]]),
  safety: z.boolean(),
  calc: z.boolean(),
  difficulty: z.number().int().min(1).max(3),
  source: z.string().trim().min(3).max(300),
  tiers: z.array(z.enum(TIERS)).min(1),
  federations: z.array(z.enum(FEDERATIONS.map((f) => f[0]) as [string, ...string[]])).min(1).optional(),
  // Année ou référence de la révision du document de standards : sert à savoir quoi revoir à chaque mise à jour.
  revision: z.string().trim().min(2).max(40).optional(),
  variants: z.array(variant).min(1).max(2),
});
type Question = z.infer<typeof question>;

function businessErrors(q: Question): string[] {
  const errors: string[] = [];
  // Tronc commun : la théorie sert à toutes les fédérations sauf mention contraire. Les standards sont toujours propres à une fédération.
  if (q.domain === "standards" && !q.federations) errors.push("une question de standards doit nommer sa ou ses fédérations");
  if (q.domain === "standards" && !q.revision) errors.push("une question de standards doit indiquer la révision du document (revision)");
  const units = q.variants.map((v) => v.units);
  if (new Set(units).size !== units.length) errors.push("deux variantes ont les mêmes unités");
  if (units.includes("any") && units.length > 1) errors.push("une variante « any » doit être seule");
  if (!units.includes("any") && units.length !== 2) errors.push("une question avec unités doit avoir les variantes metric et imperial");
  if (q.calc && units.includes("any")) errors.push("une question de calcul doit exister en metric et en imperial");
  for (const v of q.variants) {
    for (const [locale, t] of Object.entries(v.texts)) {
      const normalized = t!.choices.map((c) => c.toLowerCase().replace(/\s+/g, " "));
      if (new Set(normalized).size !== 4) errors.push(`${v.units}/${locale} : deux propositions identiques`);
    }
  }
  return errors;
}

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes("--apply");
  const status = process.argv.includes("--validated") ? "validated" : "draft";
  if (!file) throw new Error("Usage : npm run questions:import -- fichier.json [--apply] [--validated]");

  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(raw)) throw new Error("Le fichier doit contenir un tableau de questions.");

  const valid: Question[] = [];
  let rejected = 0;
  const keys = new Set<string>();
  raw.forEach((item, i) => {
    const parsed = question.safeParse(item);
    const label = `#${i + 1}${typeof item === "object" && item && "key" in item ? ` (${String((item as { key: unknown }).key)})` : ""}`;
    const errors = parsed.success ? businessErrors(parsed.data) : parsed.error.issues.map((e) => `${e.path.join(".")} : ${e.message}`);
    if (parsed.success && keys.has(parsed.data.key)) errors.push("clé en double dans le fichier");
    if (parsed.success && errors.length === 0) {
      keys.add(parsed.data.key);
      valid.push(parsed.data);
    } else {
      rejected++;
      console.log(`REFUS ${label}\n  - ${errors.join("\n  - ")}`);
    }
  });

  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle({ client, schema });
  try {
    const existing = valid.length
      ? await db.select({ key: schema.questions.importKey }).from(schema.questions).where(inArray(schema.questions.importKey, valid.map((q) => q.key)))
      : [];
    const known = new Set(existing.map((e) => e.key));
    const fresh = valid.filter((q) => !known.has(q.key));
    console.log(`\n${raw.length} lue(s) · ${rejected} refusée(s) · ${known.size} déjà en base (ignorées) · ${fresh.length} à importer`);

    if (!apply) {
      console.log("Contrôle seul : rien n'a été écrit. Ajoute --apply pour importer.");
      return;
    }
    if (rejected > 0) throw new Error("Import annulé : corrige d'abord les questions refusées.");

    const { domainIds, levels } = await ensureReference(db);
    await db.transaction(async (tx) => {
      for (const q of fresh) {
        const [row] = await tx
          .insert(schema.questions)
          .values({
            publicId: pid(), domainId: domainIds.get(q.domain)!, difficulty: q.difficulty, safety: q.safety, isCalc: q.calc,
            status, sourceRef: q.revision ? `${q.source} · révision ${q.revision}` : q.source, isMock: false, importKey: q.key, family: q.family ?? null,
          })
          .returning();
        for (const v of q.variants) {
          const [vr] = await tx.insert(schema.questionVariants).values({ questionId: row.id, units: v.units }).returning();
          const choiceIds: number[] = [];
          for (let i = 0; i < 4; i++) {
            const [c] = await tx.insert(schema.choices).values({ publicId: pid(), variantId: vr.id, position: i, correct: i === 0 }).returning();
            choiceIds.push(c.id);
          }
          for (const [locale, t] of Object.entries(v.texts)) {
            await tx.insert(schema.questionTexts).values({ variantId: vr.id, locale, stem: t!.stem, explanation: t!.explanation, status: "published" });
            await tx.insert(schema.choiceTexts).values(t!.choices.map((c, i) => ({ choiceId: choiceIds[i], locale, text: c })));
          }
        }
        const scope = levels.filter((l) => (q.tiers as string[]).includes(l.tier) && (!q.federations || q.federations.includes(l.federation)));
        if (scope.length > 0) await tx.insert(schema.questionScopes).values(scope.map((l) => ({ questionId: row.id, levelId: l.id })));
      }
      if (status === "validated" && fresh.length > 0) {
        await tx.insert(schema.auditLog).values({ actorUserId: null, action: "question.import.validated", target: `${basename(file)} : ${fresh.length} question(s)` });
      }
    });
    console.log(
      status === "validated"
        ? `${fresh.length} question(s) importée(s) en validé : elles sont servies dès maintenant.`
        : `${fresh.length} question(s) importée(s) en brouillon. Valide-les dans l'admin pour les servir.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
