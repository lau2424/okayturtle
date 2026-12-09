// Installe le référentiel (fédérations, domaines, niveaux, format de l'examen blanc) sans rien effacer.
// À lancer une fois sur une base neuve, y compris en production : npm run db:reference
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/db/schema";
import { ensureExamFormats, ensureReference } from "./reference-data";

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
ensureReference(drizzle({ client, schema }))
  .then(async ({ domainIds, levels }) => {
    const formats = await ensureExamFormats(drizzle({ client, schema }), domainIds, levels);
    console.log(`Référentiel en place : ${domainIds.size} domaines, ${levels.length} niveaux, ${formats} format(s) d'examen blanc posé(s).`);
    await client.end();
  })
  .catch(async (e) => {
    console.error(e);
    await client.end();
    process.exit(1);
  });
