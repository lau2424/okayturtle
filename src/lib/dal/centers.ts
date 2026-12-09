import "server-only";
import { cache } from "react";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { newPublicId } from "../ids";
import { adminEmails, appUrl } from "../config";
import { rateLimit } from "../ratelimit";
import { audit } from "../audit";
import { sendCenterAppliedAlert } from "../email";
import type { CurrentUser } from "./auth";
import { lockCenter } from "./center-stock";

// Espace centre de plongée (docs/21-offre-centres.md). Rattaché au compte ordinaire du gérant.

export type CenterStatus = "pending" | "approved" | "refused" | "suspended" | "closed";

export type MyCenter = {
  publicId: string;
  name: string;
  country: string;
  vatNumber: string | null;
  website: string | null;
  emailLocale: string;
  status: CenterStatus;
  reviewNote: string | null;
  createdAt: Date;
};

export type CenterInput = { name: string; country: string; vatNumber: string; website: string; emailLocale: string };

const columns = {
  publicId: schema.diveCenters.publicId,
  name: schema.diveCenters.name,
  country: schema.diveCenters.country,
  vatNumber: schema.diveCenters.vatNumber,
  website: schema.diveCenters.website,
  emailLocale: schema.diveCenters.emailLocale,
  status: schema.diveCenters.status,
  reviewNote: schema.diveCenters.reviewNote,
  createdAt: schema.diveCenters.createdAt,
};

/** Centre du compte connecté, mémorisé pour la durée de la requête. */
export const getMyCenter = cache(async (userId: number): Promise<MyCenter | null> => {
  const [row] = await db.select(columns).from(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, userId)).limit(1);
  return row ? { ...row, status: row.status as CenterStatus } : null;
});

/** Identifiant interne du centre du compte. Reste côté serveur : jamais transmis à un composant. */
export async function getMyCenterId(userId: number): Promise<number | null> {
  const [row] = await db.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, userId)).limit(1);
  return row?.id ?? null;
}

/** Vrai si le compte gère un centre qui n'est pas fermé : il ne peut alors pas supprimer son compte. */
export async function managesOpenCenter(userId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.diveCenters.id })
    .from(schema.diveCenters)
    .where(and(eq(schema.diveCenters.managerUserId, userId), ne(schema.diveCenters.status, "closed")))
    .limit(1);
  return !!row;
}

/**
 * Demande d'espace centre, ou nouvelle demande après un refus.
 * Une adresse d'administrateur ne gère pas de centre : sa session est courte et sa connexion mène à l'admin.
 */
export async function applyForCenter(user: CurrentUser, input: CenterInput): Promise<"ok" | "admin" | "exists" | "limited"> {
  if (user.role === "admin" || adminEmails().includes(user.email)) return "admin";
  if (!(await rateLimit(`center:apply:${user.id}`, 5, 3600))) return "limited";

  const values = {
    name: input.name,
    country: input.country,
    vatNumber: input.vatNumber || null,
    website: input.website || null,
    emailLocale: input.emailLocale,
  };
  const [existing] = await db
    .select({ id: schema.diveCenters.id, publicId: schema.diveCenters.publicId, status: schema.diveCenters.status })
    .from(schema.diveCenters)
    .where(eq(schema.diveCenters.managerUserId, user.id))
    .limit(1);

  let publicId: string;
  if (existing) {
    if (existing.status !== "refused") return "exists";
    // Seul un centre refusé peut redemander, et seulement s'il est toujours refusé au moment de l'écriture.
    const updated = await db
      .update(schema.diveCenters)
      .set({ ...values, status: "pending", reviewNote: null, reviewedAt: null })
      .where(and(eq(schema.diveCenters.id, existing.id), eq(schema.diveCenters.status, "refused")))
      .returning({ id: schema.diveCenters.id });
    if (updated.length === 0) return "exists";
    publicId = existing.publicId;
  } else {
    const inserted = await db
      .insert(schema.diveCenters)
      .values({ publicId: newPublicId(), managerUserId: user.id, ...values })
      .onConflictDoNothing()
      .returning({ publicId: schema.diveCenters.publicId });
    if (inserted.length === 0) return "exists";
    publicId = inserted[0].publicId;
  }

  await audit(user.id, existing ? "center.reapplied" : "center.applied", `center:${publicId}`);
  await sendCenterAppliedAlert(adminEmails(), input.name, `${appUrl()}/admin/centers`).catch(() =>
    audit(null, "email.failed", "alerte de demande de centre"),
  );
  return "ok";
}

/**
 * Fermeture de l'espace centre par son gérant. Définitive (règle 43) : sous verrou du centre, les invitations
 * en attente sont annulées et les unités restantes de chaque lot sont inscrites au journal comme perdues.
 */
export async function closeMyCenter(user: CurrentUser): Promise<boolean> {
  const closed = await db.transaction(async (tx) => {
    const [center] = await tx.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, user.id)).limit(1);
    if (!center) return null;
    const locked = await lockCenter(tx, center.id);
    if (!locked || locked.status === "closed") return null;
    await tx.update(schema.diveCenters).set({ status: "closed" }).where(eq(schema.diveCenters.id, center.id));
    await tx.execute(sql`update center_invitations set status = 'cancelled' where center_id = ${center.id} and status in ('pending', 'failed')`);
    // Unités restantes des lots encore utilisables : perdues. Un lot déjà expiré a déjà son mouvement d'expiration.
    await tx.execute(sql`
      insert into center_unit_movements (center_id, order_id, kind, quantity, actor_user_id)
      select center_id, id, 'closure', -(pack_size - units_used - units_refunding - units_refunded), ${user.id}
      from center_orders
      where center_id = ${center.id} and status = 'paid' and expires_at > now()
        and pack_size - units_used - units_refunding - units_refunded > 0
    `);
    return locked.publicId;
  });
  if (!closed) return false;
  await audit(user.id, "center.closed", `center:${closed}`);
  return true;
}

/**
 * Réglages du centre par son gérant (écran C10) : nom affiché et langue par défaut des e-mails.
 * Décision du 2026-12-09 : le nouveau nom s'applique tout de suite, sans repasser par la validation admin.
 * Le changement est écrit au journal avec l'ancien nom, pour que l'admin puisse le retrouver.
 */
export async function updateMyCenterSettings(user: CurrentUser, input: { name: string; emailLocale: string }): Promise<"ok" | "not-approved" | "limited"> {
  const [current] = await db
    .select({ id: schema.diveCenters.id, publicId: schema.diveCenters.publicId, name: schema.diveCenters.name, status: schema.diveCenters.status })
    .from(schema.diveCenters)
    .where(eq(schema.diveCenters.managerUserId, user.id))
    .limit(1);
  if (!current || current.status !== "approved") return "not-approved";
  if (!(await rateLimit(`center:settings:${user.id}`, 20, 3600))) return "limited";
  await db
    .update(schema.diveCenters)
    .set({ name: input.name, emailLocale: input.emailLocale })
    .where(and(eq(schema.diveCenters.id, current.id), eq(schema.diveCenters.status, "approved")));
  if (current.name !== input.name) {
    await audit(user.id, "center.renamed", `center:${current.publicId} « ${current.name} » → « ${input.name} »`);
  }
  return "ok";
}
