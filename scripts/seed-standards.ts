// Ajoute les standards de démonstration à une base de développement existante, sans rien effacer.
//   npm run db:seed:standards
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/db/schema";
import { ensureReference } from "./reference-data";
import { addDemoStandards } from "./demo-standards";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Données de démonstration interdites en production");
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) throw new Error(`Refusé : la base visée (${host}) n'est pas locale.`);
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const db = drizzle({ client, schema });
    const { domainIds, levels } = await ensureReference(db);
    console.log(`${await addDemoStandards(db, domainIds, levels)} question(s) de standards de démonstration ajoutée(s).`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
