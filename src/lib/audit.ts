import "server-only";
import { db, schema } from "./db";

export async function audit(actorUserId: number | null, action: string, target = ""): Promise<void> {
  await db.insert(schema.auditLog).values({ actorUserId, action, target: target.slice(0, 300) });
}
