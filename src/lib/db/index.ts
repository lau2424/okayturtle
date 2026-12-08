import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __pg?: ReturnType<typeof postgres> };

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manquant");
  if (!globalForDb.__pg) globalForDb.__pg = postgres(url, { max: 10 });
  return globalForDb.__pg;
}

export const db = drizzle({ client: client(), schema });
export { schema };
