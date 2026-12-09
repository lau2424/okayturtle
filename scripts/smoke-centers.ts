// Test d'intégration de l'offre centres de plongée (docs/21-offre-centres.md), sur la base de développement.
// Lancer : npm run test:smoke (avec scripts/smoke.ts)
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { newPublicId } from "../src/lib/ids";
import { canonicalEmail } from "../src/lib/config";
import { openEntitlement } from "../src/lib/dal/entitlements";
import { getAccess } from "../src/lib/dal/access";
import { cronAuthorized } from "../src/lib/scheduled";
import { applyForCenter, closeMyCenter, getMyCenter, managesOpenCenter } from "../src/lib/dal/centers";
import { applyCenterDecision, suspendCentersOfBlockedUser } from "../src/lib/dal/center-decisions";
import { runMaintenance } from "../src/lib/maintenance";
import type { CurrentUser } from "../src/lib/dal/auth";
import { createCenterCheckout, getMyCenterOrderStatus, listMyCenterOrders } from "../src/lib/dal/center-billing";
import { getCenterStock } from "../src/lib/dal/center-stock";
import { handleStripeEvent } from "../src/lib/dal/billing";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}

const DAY = 86_400_000;
const PREFIX = "smoke-center-";

/** Supprime les comptes de test de ce script et tout ce qui s'y rattache. */
async function cleanup() {
  const users = await db.execute<{ id: number }>(sql`select id from users where email like ${PREFIX + "%"}`);
  for (const u of users) {
    const id = Number(u.id);
    const centers = await db.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, id));
    for (const c of centers) {
      await db.delete(schema.centerUnitMovements).where(eq(schema.centerUnitMovements.centerId, c.id));
      await db.delete(schema.centerOrders).where(eq(schema.centerOrders.centerId, c.id));
    }
    await db.delete(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, id));
    await db.delete(schema.entitlements).where(eq(schema.entitlements.userId, id));
    await db.delete(schema.orders).where(eq(schema.orders.userId, id));
    await db.delete(schema.users).where(eq(schema.users.id, id));
  }
}

async function makeUser(name: string) {
  const email = `${PREFIX}${name}@smoke.test`;
  const [u] = await db
    .insert(schema.users)
    .values({ publicId: newPublicId(), email, emailCanonical: canonicalEmail(email), verifiedAt: new Date() })
    .returning();
  return u;
}

function asCurrent(u: { id: number; publicId: string; email: string }, role: "candidate" | "admin" = "candidate"): CurrentUser {
  return { id: u.id, publicId: u.publicId, email: u.email, role, locale: "fr", units: "metric", levelId: null };
}

const centerInput = { name: "Centre Smoke", country: "FR", vatNumber: "", website: "", emailLocale: "fr" };

async function centerStatus(userId: number) {
  const [row] = await db.select({ status: schema.diveCenters.status, note: schema.diveCenters.reviewNote, publicId: schema.diveCenters.publicId })
    .from(schema.diveCenters).where(eq(schema.diveCenters.managerUserId, userId));
  return row;
}

/** Jours entiers entre maintenant et la date, arrondis. */
const daysFromNow = (d: Date | null) => (d ? Math.round((d.getTime() - Date.now()) / DAY) : -1);

async function main() {
  await cleanup();

  // --- Étape 0 : ouverture des droits d'accès ---
  const u1 = await makeUser("acces");
  await db.transaction((tx) => openEntitlement(tx, { userId: u1.id, tier: "instructor", source: "admin" }));
  await db.transaction((tx) => openEntitlement(tx, { userId: u1.id, tier: "divemaster", source: "admin" }));
  const rows = await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, u1.id));
  const dm = rows.find((r) => r.tier === "divemaster");
  check("Divemaster offert pendant un accès moniteur : fin repoussée à 60 jours", daysFromNow(dm?.endsAt ?? null) === 60, `${daysFromNow(dm?.endsAt ?? null)} j`);
  check("origine enregistrée", rows.every((r) => r.source === "admin"));
  const a1 = await getAccess(u1.id);
  check("l'accès affiché reste le moniteur tant qu'il dure", a1.tier === "instructor" && daysFromNow(a1.endsAt) === 30);

  // Deux ouvertures simultanées sur le même compte : le verrou les met l'une après l'autre, aucun jour perdu.
  const u2 = await makeUser("simultane");
  // La première transaction reste ouverte une demi-seconde après son ouverture ; la seconde démarre pendant ce temps.
  await Promise.all([
    db.transaction(async (tx) => {
      await openEntitlement(tx, { userId: u2.id, tier: "divemaster", source: "admin" });
      await tx.execute(sql`select pg_sleep(0.5)`);
    }),
    new Promise((r) => setTimeout(r, 150)).then(() =>
      db.transaction((tx) => openEntitlement(tx, { userId: u2.id, tier: "divemaster", source: "admin" })),
    ),
  ]);
  const a2 = await getAccess(u2.id);
  check("deux ouvertures simultanées : 60 jours au total", daysFromNow(a2.endsAt) === 60, `${daysFromNow(a2.endsAt)} j`);

  // Idempotence : un second droit pour la même commande est refusé.
  const [order] = await db.insert(schema.orders).values({ publicId: newPublicId(), userId: u2.id, tier: "divemaster", kind: "purchase" }).returning();
  const first = await db.transaction((tx) => openEntitlement(tx, { userId: u2.id, tier: "divemaster", source: "purchase", orderId: order.id }));
  const second = await db.transaction((tx) => openEntitlement(tx, { userId: u2.id, tier: "divemaster", source: "purchase", orderId: order.id }));
  check("même commande : un seul droit", first !== null && second === null);

  // --- Étape 0 : secret de la tâche planifiée ---
  const saved = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "";
  check("tâche planifiée : fermée sans secret configuré", !cronAuthorized("Bearer "));
  process.env.CRON_SECRET = "s".repeat(31);
  check("tâche planifiée : secret trop court refusé", !cronAuthorized("Bearer " + "s".repeat(31)));
  process.env.CRON_SECRET = "c".repeat(40);
  check("tâche planifiée : bon secret accepté", cronAuthorized("Bearer " + "c".repeat(40)));
  check("tâche planifiée : mauvais secret refusé", !cronAuthorized("Bearer " + "d".repeat(40)) && !cronAuthorized(null) && !cronAuthorized("c".repeat(40)));
  process.env.CRON_SECRET = saved;

  // --- Étape 1 : espace centre ---
  await db.execute(sql`delete from rate_limits where key like 'center:apply:%'`);
  const managerRow = await makeUser("gerant");
  const manager = asCurrent(managerRow);
  check("candidat sans centre", (await getMyCenter(manager.id)) === null && !(await managesOpenCenter(manager.id)));
  check("demande d'espace centre acceptée", (await applyForCenter(manager, centerInput)) === "ok");
  check("demande enregistrée en attente", (await centerStatus(manager.id))?.status === "pending" && (await managesOpenCenter(manager.id)));
  check("seconde demande refusée", (await applyForCenter(manager, centerInput)) === "exists");
  const adminRow = await makeUser("admin");
  check("une adresse admin ne gère pas de centre", (await applyForCenter(asCurrent(adminRow, "admin"), centerInput)) === "admin");

  const pid = (await centerStatus(manager.id)).publicId;
  check("refus sans motif impossible", !(await applyCenterDecision(adminRow.id, pid, "refuse", "")));
  check("refus motivé", (await applyCenterDecision(adminRow.id, pid, "refuse", "Site introuvable")) && (await centerStatus(manager.id)).status === "refused");
  check("le motif est gardé", (await centerStatus(manager.id)).note === "Site introuvable");
  check("nouvelle demande après refus", (await applyForCenter(manager, { ...centerInput, website: "https://smoke.test" })) === "ok");
  const resub = await centerStatus(manager.id);
  check("nouvelle demande : en attente, motif effacé", resub.status === "pending" && resub.note === null);
  check("suspension impossible depuis l'attente", !(await applyCenterDecision(adminRow.id, pid, "suspend", "x")));
  check("validation", (await applyCenterDecision(adminRow.id, pid, "approve", "")) && (await centerStatus(manager.id)).status === "approved");
  check("validation rejouée : sans effet", !(await applyCenterDecision(adminRow.id, pid, "approve", "")));
  check("suspension motivée", (await applyCenterDecision(adminRow.id, pid, "suspend", "Revente")) && (await centerStatus(manager.id)).status === "suspended");
  check("pas de validation directe d'un centre suspendu", !(await applyCenterDecision(adminRow.id, pid, "approve", "")));
  check("réactivation", (await applyCenterDecision(adminRow.id, pid, "reactivate", "")) && (await centerStatus(manager.id)).status === "approved");

  // Gérant bloqué : centre suspendu, et pas de réactivation tant que le compte reste bloqué.
  await db.update(schema.users).set({ blocked: true }).where(eq(schema.users.id, manager.id));
  await suspendCentersOfBlockedUser(manager.id);
  check("gérant bloqué : centre suspendu", (await centerStatus(manager.id)).status === "suspended");
  check("gérant bloqué : réactivation refusée", !(await applyCenterDecision(adminRow.id, pid, "reactivate", "")));
  await db.update(schema.users).set({ blocked: false }).where(eq(schema.users.id, manager.id));
  check("gérant débloqué : réactivation possible", await applyCenterDecision(adminRow.id, pid, "reactivate", ""));

  check("fermeture par le gérant", (await closeMyCenter(manager)) && (await centerStatus(manager.id)).status === "closed");
  check("centre fermé : le compte peut être supprimé", !(await managesOpenCenter(manager.id)));
  check("centre fermé : plus aucune décision", !(await applyCenterDecision(adminRow.id, pid, "reactivate", "")) && !(await applyCenterDecision(adminRow.id, pid, "approve", "")));
  check("centre fermé : pas de nouvelle demande", (await applyForCenter(manager, centerInput)) === "exists");

  // La purge des comptes jamais confirmés passe avec la table des centres en place.
  const ghostEmail = `${PREFIX}fantome@smoke.test`;
  await db.insert(schema.users).values({ publicId: newPublicId(), email: ghostEmail, emailCanonical: ghostEmail, createdAt: new Date(Date.now() - 2 * DAY) });
  await db.execute(sql`delete from rate_limits where key = 'maintenance'`);
  let purgeOk = true;
  try { await runMaintenance(); } catch { purgeOk = false; }
  const [ghost] = await db.select().from(schema.users).where(eq(schema.users.email, ghostEmail));
  check("purge des comptes jamais confirmés : sans erreur", purgeOk && !ghost);

  // --- Étape 2 : achat des lots ---
  await db.execute(sql`delete from rate_limits where key like 'center:%'`);
  const buyerRow = await makeUser("acheteur");
  const buyer = asCurrent(buyerRow);
  await applyForCenter(buyer, { ...centerInput, name: "Centre Acheteur" });
  check("achat refusé tant que le centre n'est pas validé", (await createCenterCheckout(buyer, "divemaster", 10, "fr")).ok === false);
  const buyerPid = (await centerStatus(buyer.id)).publicId;
  await applyCenterDecision(adminRow.id, buyerPid, "approve", "");
  const [buyerCenter] = await db.select().from(schema.diveCenters).where(eq(schema.diveCenters.publicId, buyerPid));
  const bought = await createCenterCheckout(buyer, "divemaster", 10, "fr");
  check("achat simulé d'un lot de 10 (mode développement)", bought.ok);
  let stock = await getCenterStock(buyerCenter.id);
  check("stock Divemaster crédité de 10", stock.divemaster.stock === 10 && stock.divemaster.available === 10 && stock.instructor.stock === 0);
  const [lot] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.centerId, buyerCenter.id));
  check("prix unitaire fixé par le serveur (16,15 € HT)", lot.unitPriceCents === 1615 && lot.amountCents === 16150);
  check("expiration 12 mois après le paiement", Math.round((lot.expiresAt!.getTime() - lot.paidAt!.getTime()) / DAY) >= 365);
  check("première expiration affichée", stock.divemaster.nextExpiry?.getTime() === lot.expiresAt!.getTime());

  // Webhook Stripe d'un lot : seule la session créée par le serveur crédite, une seule fois.
  const [pendingLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: buyerCenter.id, tier: "instructor", packSize: 30, unitPriceCents: 2175, stripeSessionId: "cs_test_center_" + newPublicId(),
  }).returning();
  const centerEvent = (id: string, sessionId: string, ref: string, status = "paid") => ({
    id, type: "checkout.session.completed",
    data: { object: { id: sessionId, client_reference_id: ref, payment_status: status, amount_total: 78300, currency: "eur", payment_intent: "pi_center_" + ref, invoice: "in_center_" + ref, metadata: { kind: "center_order" } } },
  }) as never;
  await handleStripeEvent(centerEvent("evt_c_wrong_" + pendingLot.publicId, "cs_test_autre", pendingLot.publicId));
  check("webhook lot : session qui ne correspond pas, rien crédité", (await getCenterStock(buyerCenter.id)).instructor.stock === 0);
  await handleStripeEvent(centerEvent("evt_c_unpaid_" + pendingLot.publicId, pendingLot.stripeSessionId!, pendingLot.publicId, "unpaid"));
  check("webhook lot : paiement non réglé, rien crédité", (await getCenterStock(buyerCenter.id)).instructor.stock === 0);
  const okEvt = "evt_c_ok_" + pendingLot.publicId;
  await handleStripeEvent(centerEvent(okEvt, pendingLot.stripeSessionId!, pendingLot.publicId));
  await handleStripeEvent(centerEvent(okEvt, pendingLot.stripeSessionId!, pendingLot.publicId));
  await handleStripeEvent(centerEvent("evt_c_dup_" + pendingLot.publicId, pendingLot.stripeSessionId!, pendingLot.publicId));
  stock = await getCenterStock(buyerCenter.id);
  const [credits] = await db.execute<{ n: number }>(sql`select count(*)::int as n from center_unit_movements where order_id = ${pendingLot.id} and kind = 'credit'`);
  check("webhook lot : rejeu et doublon, un seul crédit", stock.instructor.stock === 30 && Number(credits.n) === 1, `stock=${stock.instructor.stock} crédits=${credits.n}`);
  const [paidLot] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, pendingLot.id));
  check("webhook lot : facture et paiement enregistrés", paidLot.stripeInvoiceId === "in_center_" + pendingLot.publicId && paidLot.amountCents === 78300);
  const [candidateEnts] = await db.execute<{ n: number }>(sql`select count(*)::int as n from entitlements where user_id = ${buyer.id}`);
  check("webhook lot : aucun accès candidat ouvert au gérant", Number(candidateEnts.n) === 0);

  const [failLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: buyerCenter.id, tier: "divemaster", packSize: 50, unitPriceCents: 1330, stripeSessionId: "cs_test_center_" + newPublicId(),
  }).returning();
  await handleStripeEvent({ id: "evt_c_fail_" + failLot.publicId, type: "checkout.session.async_payment_failed", data: { object: { id: failLot.stripeSessionId } } } as never);
  const [failed] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, failLot.id));
  check("paiement différé refusé : lot marqué en échec, hors stock", failed.status === "failed" && (await getCenterStock(buyerCenter.id)).divemaster.stock === 10);

  // Vues du gérant : ses lots seulement.
  const mine = await listMyCenterOrders(buyer);
  check("liste des achats : lots payés seulement", mine.length === 2 && mine.every((o) => o.status === "paid"));
  check("état d'un lot : visible par son centre", (await getMyCenterOrderStatus(buyer, lot.publicId))?.status === "paid");
  const strangerRow = await makeUser("autre-centre");
  await applyForCenter(asCurrent(strangerRow), { ...centerInput, name: "Autre centre" });
  check("état d'un lot : invisible pour un autre centre", (await getMyCenterOrderStatus(asCurrent(strangerRow), lot.publicId)) === null);

  // Lot expiré : hors stock. Garde-fou en base : pas plus d'unités consommées que le lot n'en contient.
  await db.update(schema.centerOrders).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.centerOrders.id, lot.id));
  check("lot expiré : sorti du stock", (await getCenterStock(buyerCenter.id)).divemaster.stock === 0);
  let rejected = false;
  try { await db.update(schema.centerOrders).set({ unitsUsed: 11 }).where(eq(schema.centerOrders.id, lot.id)); } catch { rejected = true; }
  check("garde-fou : 11 unités utilisées sur un lot de 10, refusé par la base", rejected);

  await db.execute(sql`delete from stripe_events where event_id like 'evt_c_%'`);
  await db.execute(sql`delete from audit_log where action like 'center.%'`);
  await cleanup();
  console.log(failures === 0 ? "\nTous les contrôles des centres passent." : `\n${failures} contrôle(s) des centres en échec.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
