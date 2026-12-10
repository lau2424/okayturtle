import "server-only";
import { eq, or, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { canonicalEmail } from "../config";
import { hashToken } from "../ids";

/** Durée d'inactivité au bout de laquelle un compte est effacé. Annoncée dans la page Confidentialité. */
export const INACTIVE_ACCOUNT_YEARS = 3;

/**
 * Efface un compte : par son titulaire (page Compte) ou après trois ans d'inactivité.
 * Les commandes sont conservées sans lien nominatif (obligation comptable).
 * Les réponses sont conservées sous forme anonyme : elles restent attachées à une ligne sans adresse,
 * sans langue ni niveau, et servent uniquement aux statistiques par question.
 */
export async function eraseAccount(user: { id: number; publicId: string; email: string }): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(schema.entitlements).where(eq(schema.entitlements.userId, user.id));
    const anonymous = `deleted-${user.publicId}@invalid`;
    await tx.delete(schema.sessions).where(eq(schema.sessions.userId, user.id));
    await tx.delete(schema.magicTokens).where(eq(schema.magicTokens.userId, user.id));
    await tx.delete(schema.reports).where(eq(schema.reports.userId, user.id));
    // Centres : le lien et l'accord de partage disparaissent ; l'adresse des invitations activées est masquée,
    // le centre garde seulement la trace d'une unité utilisée.
    await tx.delete(schema.centerStudents).where(eq(schema.centerStudents.userId, user.id));
    // Toutes les invitations envoyées à cette adresse exacte (règles 16 et 33), pas seulement celles activées.
    // Une invitation encore en attente est annulée : sa place revient au centre.
    await tx
      .update(schema.centerInvitations)
      .set({ email: anonymous, emailCanonical: anonymous, status: sql`case when ${schema.centerInvitations.status} = 'pending' then 'cancelled' else ${schema.centerInvitations.status} end` })
      .where(or(eq(schema.centerInvitations.userId, user.id), eq(schema.centerInvitations.email, user.email)));
    await tx
      .update(schema.users)
      // L'adresse canonique est conservée sous forme hachée : elle empêche de rejouer l'essai gratuit
      // en supprimant puis en recréant le compte, sans permettre de retrouver l'adresse.
      .set({
        email: anonymous, emailCanonical: `deleted:${hashToken(canonicalEmail(user.email))}`, blocked: true, levelId: null, locale: "en",
        firstName: null, ageRange: null, country: null, examMonth: null, trainingCenter: null, referral: null, diveCount: null, goal: null,
        marketingOptInAt: null,
      })
      .where(eq(schema.users.id, user.id));
  });
}

/**
 * Efface les comptes sans connexion, sans séance et sans accès en cours depuis trois ans.
 * Épargnés : les administrateurs, les gérants d'un espace centre non fermé, les comptes déjà effacés.
 * Par lots de 50 : la tâche repasse toutes les heures.
 */
export async function eraseInactiveAccounts(): Promise<number> {
  const rows = (await db.execute(sql`
    select u.id, u.public_id as "publicId", u.email
    from users u
    where u.role <> 'admin'
      and u.email not like 'deleted-%@invalid'
      and greatest(
            coalesce(u.last_login_at, u.created_at),
            u.created_at,
            coalesce((select max(a.started_at) from attempts a where a.user_id = u.id), u.created_at),
            coalesce((select max(e.ends_at) from entitlements e where e.user_id = u.id), u.created_at)
          ) < now() - make_interval(years => ${INACTIVE_ACCOUNT_YEARS})
      and not exists (select 1 from dive_centers c where c.manager_user_id = u.id and c.status <> 'closed')
    limit 50
  `)) as unknown as { id: number; publicId: string; email: string }[];
  for (const row of rows) await eraseAccount(row);
  return rows.length;
}
