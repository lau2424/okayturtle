// Test d'intégration de l'offre centres de plongée (docs/21-offre-centres.md), sur la base de développement.
// Lancer : npm run test:smoke (avec scripts/smoke.ts)
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { newPublicId } from "../src/lib/ids";
import { canonicalEmail } from "../src/lib/config";
import { openEntitlement } from "../src/lib/dal/entitlements";
import { getAccess } from "../src/lib/dal/access";
import { cronAuthorized } from "../src/lib/scheduled";
import { applyForCenter, closeMyCenter, getMyCenter, managesOpenCenter, updateMyCenterSettings } from "../src/lib/dal/centers";
import { applyCenterDecision, suspendCentersOfBlockedUser } from "../src/lib/dal/center-decisions";
import { runMaintenance } from "../src/lib/maintenance";
import type { CurrentUser } from "../src/lib/dal/auth";
import { createCenterCheckout, getMyCenterOrderStatus, listMyCenterOrders } from "../src/lib/dal/center-billing";
import { getCenterStock } from "../src/lib/dal/center-stock";
import { handleStripeEvent } from "../src/lib/dal/billing";
import { activateInvitation, cancelInvitation, getInvitationByPublicId, getInvitationByToken, listCenterInvitations, resendInvitation, sendInvitations } from "../src/lib/dal/center-invitations";
import { parseInviteList } from "../src/lib/invite-list";
import { extendStudent, getStudentProgress, listCenterStudents, listMyAccessPeriods, listMyCenters, setShareConsent } from "../src/lib/dal/center-students";
import { hashToken } from "../src/lib/ids";
import { previewRefund, refundAmountCents, requestRefund, restoreDisputedLot, unitsForRefundedAmount } from "../src/lib/dal/center-refunds";
import { runCenterTasks } from "../src/lib/dal/center-tasks";
import { applyGift, computeCenterIndicators } from "../src/lib/dal/center-admin-core";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}

const DAY = 86_400_000;
const PREFIX = "smoke-center-";

/** Supprime les comptes de test de ce script et tout ce qui s'y rattache, dans l'ordre des clés étrangères. */
async function cleanup() {
  const users = (await db.execute<{ id: number }>(sql`select id from users where email like ${PREFIX + "%"}`)).map((u) => Number(u.id));
  const centers = (await db.execute<{ id: number }>(sql`select c.id from dive_centers c join users u on u.id = c.manager_user_id where u.email like ${PREFIX + "%"}`)).map((c) => Number(c.id));
  for (const id of users) await db.delete(schema.entitlements).where(eq(schema.entitlements.userId, id));
  for (const id of centers) {
    await db.execute(sql`delete from entitlements where center_order_id in (select id from center_orders where center_id = ${id})`);
    await db.execute(sql`delete from center_students where center_id = ${id}`);
    await db.execute(sql`delete from center_unit_movements where center_id = ${id}`);
    await db.execute(sql`delete from center_invitations where center_id = ${id}`);
    await db.execute(sql`delete from center_orders where center_id = ${id}`);
    await db.execute(sql`delete from dive_centers where id = ${id}`);
  }
  for (const id of users) {
    await db.delete(schema.orders).where(eq(schema.orders.userId, id));
    await db.execute(sql`delete from sessions where user_id = ${id}`);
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

  // --- Étape 3 : invitations et activation ---
  await db.execute(sql`delete from rate_limits where key like 'center:%'`);
  const hostRow = await makeUser("hote");
  const host = asCurrent(hostRow);
  await applyForCenter(host, { ...centerInput, name: "Centre Hôte" });
  const hostPid = (await centerStatus(host.id)).publicId;
  await applyCenterDecision(adminRow.id, hostPid, "approve", "");
  const [hostCenter] = await db.select().from(schema.diveCenters).where(eq(schema.diveCenters.publicId, hostPid));
  const hc = hostCenter.id;
  // Deux lots Divemaster : celui qui expire le plus tôt doit servir en premier (règle 3).
  const soon = new Date(Date.now() + 30 * DAY), later = new Date(Date.now() + 300 * DAY);
  const [lotLate] = await db.insert(schema.centerOrders).values({ publicId: newPublicId(), centerId: hc, tier: "divemaster", packSize: 2, unitPriceCents: 1900, status: "paid", paidAt: new Date(), expiresAt: later }).returning();
  const [lotSoon] = await db.insert(schema.centerOrders).values({ publicId: newPublicId(), centerId: hc, tier: "divemaster", packSize: 2, unitPriceCents: 1900, status: "paid", paidAt: new Date(), expiresAt: soon }).returning();
  const em = (name: string) => `${PREFIX}${name}@smoke.test`;
  const list = (...names: string[]) => parseInviteList(names.map(em).join("\n"), host.email);
  const [dmLevel] = await db.execute<{ public_id: string }>(sql`select l.public_id from levels l join federations f on f.id = l.federation_id where f.code = 'padi' and l.tier = 'divemaster' and l.active limit 1`);
  const [instLevel] = await db.execute<{ public_id: string }>(sql`select public_id from levels where tier = 'instructor' and active limit 1`);

  check("niveau moniteur refusé pour une unité Divemaster", (await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: instLevel.public_id, locale: "fr", list: list("x") })).ok === false);
  const sent = await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: dmLevel.public_id, locale: "fr", list: list("eleve1", "eleve2") });
  check("deux invitations envoyées", sent.ok && sent.sent.length === 2, JSON.stringify(sent));
  let st = await getCenterStock(hc);
  check("stock 4, deux en attente, deux disponibles", st.divemaster.stock === 4 && st.divemaster.pending === 2 && st.divemaster.available === 2);
  const over = await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("eleve3", "eleve4", "eleve5") });
  check("au-delà du disponible : rien n'est envoyé, il manque 1", !over.ok && over.reason === "stock" && over.missing === 1);
  check("au-delà du disponible : aucune invitation créée", (await listCenterInvitations(hc)).length === 2);
  const again = await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("eleve1") });
  check("adresse déjà invitée : écartée", !again.ok && again.reason === "empty" && again.rejected?.[0]?.reason === "pending");
  check("pas d'invitation au palier moniteur sans stock moniteur", !(await sendInvitations(hc, host.id, { tier: "instructor", levelPublicId: null, locale: "fr", list: list("eleve9") })).ok);

  // Deux envois simultanés pour la dernière place disponible... il en reste 2 : on en prend 1, puis on se bat pour la dernière.
  await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("eleve3") });
  const race = await Promise.all([
    sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("course-a") }),
    sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("course-b") }),
  ]);
  st = await getCenterStock(hc);
  check("deux envois simultanés pour une place : un seul passe", race.filter((r) => r.ok).length === 1 && st.divemaster.pending === 4 && st.divemaster.available === 0);

  // Jetons connus pour les tests : on remplace l'empreinte stockée.
  const invs = await listCenterInvitations(hc);
  const tokenFor = async (name: string) => {
    const inv = invs.find((i) => i.email === em(name))!;
    const token = "tok_" + name.replace(/[^a-z0-9]/g, "") + "_" + newPublicId();
    await db.update(schema.centerInvitations).set({ tokenHash: hashToken(token) }).where(eq(schema.centerInvitations.publicId, inv.publicId));
    return { token, publicId: inv.publicId };
  };

  // Nouvelle adresse : compte créé et confirmé, unité prise dans le lot qui expire le plus tôt.
  const t1 = await tokenFor("eleve1");
  const view1 = await getInvitationByToken(t1.token);
  check("page d'invitation : lue sans rien consommer", view1?.state === "pending" && view1.account === "none" && view1.centerName === "Centre Hôte" && view1.level?.publicId === dmLevel.public_id);
  const act1 = await activateInvitation({ token: t1.token }, { share: true, applyLevel: true, locale: "fr" });
  check("activation d'une nouvelle adresse", act1.ok && act1.newAccount);
  const [student1] = await db.select().from(schema.users).where(eq(schema.users.email, em("eleve1")));
  check("compte créé, confirmé, niveau du centre appliqué", !!student1?.verifiedAt && student1.levelId !== null);
  const acc1 = await getAccess(student1.id);
  check("accès Divemaster de 30 jours ouvert", acc1.tier === "divemaster" && daysFromNow(acc1.endsAt) === 30);
  const [ent1] = await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, student1.id));
  check("droit marqué « centre », avec son lot", ent1.source === "center" && ent1.centerOrderId === lotSoon.id);
  const [soonAfter] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotSoon.id));
  check("unité prise dans le lot qui expire le plus tôt", soonAfter.unitsUsed === 1);
  st = await getCenterStock(hc);
  check("après activation : stock 3, en attente 3, disponible 0", st.divemaster.stock === 3 && st.divemaster.pending === 3 && st.divemaster.available === 0);
  const [link1] = await db.select().from(schema.centerStudents).where(and(eq(schema.centerStudents.centerId, hc), eq(schema.centerStudents.userId, student1.id)));
  check("lien centre-élève créé, accord de partage enregistré", !!link1?.shareConsentAt);
  const replay = await activateInvitation({ token: t1.token }, { share: false, applyLevel: true, locale: "fr" });
  check("lien déjà utilisé : refusé, aucun second débit", !replay.ok && (await getCenterStock(hc)).divemaster.stock === 3);

  // Deux clics simultanés : un seul débit.
  const t2 = await tokenFor("eleve2");
  const both = await Promise.all([
    activateInvitation({ token: t2.token }, { share: false, applyLevel: true, locale: "fr" }),
    activateInvitation({ token: t2.token }, { share: false, applyLevel: true, locale: "fr" }),
  ]);
  check("deux clics simultanés : une seule activation", both.filter((r) => r.ok).length === 1 && (await getCenterStock(hc)).divemaster.stock === 2);

  // Adresse déjà confirmée : le lien d'invitation ne connecte pas (règle 18).
  const t3 = await tokenFor("eleve3");
  await db.insert(schema.users).values({ publicId: newPublicId(), email: em("eleve3"), emailCanonical: em("eleve3"), verifiedAt: new Date() });
  const [student3] = await db.select().from(schema.users).where(eq(schema.users.email, em("eleve3")));
  await db.transaction((tx) => openEntitlement(tx, { userId: student3.id, tier: "instructor", source: "admin" }));
  check("page d'invitation : compte existant signalé", (await getInvitationByToken(t3.token))?.account === "verified");
  const viaToken = await activateInvitation({ token: t3.token }, { share: false, applyLevel: false, locale: "fr" });
  check("compte confirmé : activation par le lien refusée, connexion demandée", !viaToken.ok && viaToken.reason === "login-required" && (await getCenterStock(hc)).divemaster.stock === 2);
  const wrong = await activateInvitation({ publicId: t3.publicId, sessionUserId: student1.id }, { share: false, applyLevel: false, locale: "fr" });
  check("session d'un autre compte : refusée", !wrong.ok && wrong.reason === "wrong-account");
  const levelBefore = student3.levelId;
  const viaSession = await activateInvitation({ publicId: t3.publicId, sessionUserId: student3.id }, { share: false, applyLevel: false, locale: "fr" });
  check("compte confirmé connecté : activation", viaSession.ok && !viaSession.newAccount);
  const [s3after] = await db.select().from(schema.users).where(eq(schema.users.id, student3.id));
  check("niveau proposé non accepté : niveau de l'élève conservé", s3after.levelId === levelBefore);
  const dm3 = (await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, student3.id))).find((e) => e.tier === "divemaster");
  check("Divemaster offert pendant un accès moniteur : commence après (60 jours)", daysFromNow(dm3?.endsAt ?? null) === 60, `${daysFromNow(dm3?.endsAt ?? null)} j`);

  // Compte provisoire jamais confirmé : l'activation le confirme.
  const tA = await tokenFor("course-a").catch(() => null) ?? await tokenFor("course-b");
  const provisionalEmail = (await getInvitationByPublicId(tA.publicId))!.email;
  await db.insert(schema.users).values({ publicId: newPublicId(), email: provisionalEmail, emailCanonical: provisionalEmail });
  check("compte provisoire : signalé comme tel", (await getInvitationByToken(tA.token))?.account === "unverified");
  const actA = await activateInvitation({ token: tA.token }, { share: false, applyLevel: true, locale: "fr" });
  const [prov] = await db.select().from(schema.users).where(eq(schema.users.email, provisionalEmail));
  check("compte provisoire : confirmé et activé", actA.ok && !!prov.verifiedAt);

  // Lot le plus proche épuisé : le suivant sert.
  const [soonNow] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotSoon.id));
  const [lateNow] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, lotLate.id));
  check("lots : le plus proche épuisé d'abord, puis le suivant", soonNow.unitsUsed === 2 && lateNow.unitsUsed === 2, `${soonNow.unitsUsed}/${lateNow.unitsUsed}`);
  const [moves] = await db.execute<{ s: number }>(sql`select coalesce(sum(quantity), 0)::int as s from center_unit_movements where center_id = ${hc}`);
  check("journal des mouvements : 4 débits", Number(moves.s) === -4, String(moves.s));

  // Expiration, annulation, renvoi.
  await db.insert(schema.centerOrders).values({ publicId: newPublicId(), centerId: hc, tier: "divemaster", packSize: 3, unitPriceCents: 1900, status: "paid", paidAt: new Date(), expiresAt: later });
  const exp = await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("expire", "annule") });
  check("nouveau lot : deux invitations de plus", exp.ok && exp.sent.length === 2);
  const tExp = (await listCenterInvitations(hc)).find((i) => i.email === em("expire"))!;
  await db.update(schema.centerInvitations).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.centerInvitations.publicId, tExp.publicId));
  check("invitation expirée : affichée comme telle, place libérée", (await listCenterInvitations(hc)).find((i) => i.publicId === tExp.publicId)?.state === "expired" && (await getCenterStock(hc)).divemaster.available === 2);
  const tokExp = await tokenFor("expire").catch(async () => {
    const token = "tok_exp_" + newPublicId();
    await db.update(schema.centerInvitations).set({ tokenHash: hashToken(token) }).where(eq(schema.centerInvitations.publicId, tExp.publicId));
    return { token, publicId: tExp.publicId };
  });
  check("invitation expirée : activation refusée", !(await activateInvitation({ token: tokExp.token }, { share: false, applyLevel: true, locale: "fr" })).ok);
  const tCancel = (await listCenterInvitations(hc)).find((i) => i.email === em("annule"))!;
  check("annulation", await cancelInvitation(hc, host.id, tCancel.publicId));
  check("annulation : place libérée", (await getCenterStock(hc)).divemaster.available === 3);
  check("renvoi d'une invitation expirée : nouveau délai", (await resendInvitation(hc, host.id, tExp.publicId)) === "ok" && (await listCenterInvitations(hc)).find((i) => i.publicId === tExp.publicId)?.state === "pending");
  check("renvoi : l'ancien lien ne vaut plus", (await getInvitationByToken(tokExp.token)) === null);
  check("renvoi d'une invitation annulée : refusé", (await resendInvitation(hc, host.id, tCancel.publicId)) === "not-found");
  check("un autre centre n'annule pas cette invitation", !(await cancelInvitation(buyerCenter.id, buyer.id, tExp.publicId)));

  // Comptes refusés à l'activation : bloqué, administrateur.
  const blk = await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("bloque") });
  check("invitation d'un compte bloqué envoyée (rien n'est révélé au centre)", blk.ok);
  await db.insert(schema.users).values({ publicId: newPublicId(), email: em("bloque"), emailCanonical: em("bloque"), verifiedAt: new Date(), blocked: true });
  const tB = await tokenFor("bloque").catch(async () => {
    const inv = (await listCenterInvitations(hc)).find((i) => i.email === em("bloque"))!;
    const token = "tok_blq_" + newPublicId();
    await db.update(schema.centerInvitations).set({ tokenHash: hashToken(token) }).where(eq(schema.centerInvitations.publicId, inv.publicId));
    return { token, publicId: inv.publicId };
  });
  const actB = await activateInvitation({ token: tB.token }, { share: false, applyLevel: true, locale: "fr" });
  check("compte bloqué : activation refusée, rien débité", !actB.ok && actB.reason === "refused");

  // Centre suspendu : liens en attente inutilisables, accès ouverts conservés (règle 40).
  await applyCenterDecision(adminRow.id, hostPid, "suspend", "Contrôle");
  check("centre suspendu : invitation affichée comme indisponible", (await getInvitationByToken(tB.token))?.state === "center-unavailable");
  check("centre suspendu : plus d'envoi", !(await sendInvitations(hc, host.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: list("apres") })).ok);
  check("centre suspendu : accès déjà ouvert conservé", (await getAccess(student1.id)).tier === "divemaster");
  await applyCenterDecision(adminRow.id, hostPid, "reactivate", "");

  // --- Étape 4 : élèves, prolongation, accès offerts, partage ---
  const students = await listCenterStudents(hc);
  const row1 = students.find((r) => r.email === em("eleve1"));
  const row3 = students.find((r) => r.email === em("eleve3"));
  check("élèves du centre : ceux qui ont activé, pas les invitations en attente", students.length === 4 && !!row1 && !!row3, String(students.length));
  check("élèves : partage selon l'accord", row1?.sharing === true && row3?.sharing === false);
  check("élèves : fin de l'accès offert", daysFromNow(row1?.offeredEndsAt ?? null) === 30 && row1?.unitsUsed === 1);
  st = await getCenterStock(hc);
  const availBefore = st.divemaster.available, stockBefore = st.divemaster.stock;
  check("avant prolongation : une place disponible", availBefore === 1, `${stockBefore}/${availBefore}`);
  const ext = await extendStudent(hc, host.id, student1.publicId, "divemaster");
  check("prolongation : 30 jours de plus après l'accès en cours", ext.ok && daysFromNow(ext.endsAt) === 60);
  st = await getCenterStock(hc);
  check("prolongation : une unité débitée", st.divemaster.stock === stockBefore - 1 && st.divemaster.available === 0);
  const [extMove] = await db.execute<{ n: number }>(sql`select count(*)::int as n from center_unit_movements where center_id = ${hc} and kind = 'extension'`);
  check("prolongation : inscrite au journal", Number(extMove.n) === 1);
  const ext2 = await extendStudent(hc, host.id, student1.publicId, "divemaster");
  check("prolongation : refusée si les places restantes sont réservées par des invitations", !ext2.ok && ext2.reason === "no-stock" && (await getCenterStock(hc)).divemaster.stock === stockBefore - 1);
  check("prolongation : refusée sans stock moniteur", !(await extendStudent(hc, host.id, student1.publicId, "instructor")).ok);
  const stranger = await extendStudent(hc, host.id, buyer.publicId, "divemaster");
  check("prolongation : refusée pour un compte qui n'est pas élève du centre", !stranger.ok && stranger.reason === "not-found");
  check("élèves : deux unités utilisées pour eleve1", (await listCenterStudents(hc)).find((r) => r.email === em("eleve1"))?.unitsUsed === 2);

  const periods3 = await listMyAccessPeriods(student3.id);
  const inst = periods3.find((p) => p.tier === "instructor");
  const dmUp = periods3.find((p) => p.tier === "divemaster");
  check("accès de l'élève : moniteur en cours, sans centre", !!inst && !inst.upcoming && inst.centerName === null);
  check("accès de l'élève : Divemaster offert à venir, après le moniteur", !!dmUp && dmUp.upcoming && dmUp.centerName === "Centre Hôte" && daysFromNow(dmUp.startsAt) === 30 && daysFromNow(dmUp.endsAt) === 60);
  const periods1 = await listMyAccessPeriods(student1.id);
  check("accès de l'élève : offert en cours, puis prolongation à venir", periods1.length === 2 && !periods1[0].upcoming && periods1[1].upcoming && periods1.every((p) => p.centerName === "Centre Hôte"));

  const my1 = await listMyCenters(student1.id);
  check("centres de l'élève : partage actif", my1.length === 1 && my1[0].sharing && my1[0].name === "Centre Hôte");
  await setShareConsent(student1.id, my1[0].centerPublicId, false);
  check("retrait de l'accord : le centre ne voit plus le partage", (await listCenterStudents(hc)).find((r) => r.email === em("eleve1"))?.sharing === false);
  await setShareConsent(student1.id, my1[0].centerPublicId, true);
  check("nouvel accord : partage rétabli", (await listMyCenters(student1.id))[0].sharing);
  check("accord pour un centre sans lien : sans effet", (await setShareConsent(student1.id, buyerCenter.publicId, true)) && (await listMyCenters(student1.id)).length === 1);

  // --- Étape 5 : progression vue par le centre (écran C8) ---
  // Un examen blanc terminé pour eleve1, au niveau appliqué par l'invitation : 15 bonnes réponses sur 20, seuil 75 %.
  const [q1] = await db.execute<{ qid: number; vid: number }>(sql`
    select q.id as qid, v.id as vid from questions q
    join question_variants v on v.question_id = q.id
    join question_scopes s on s.question_id = q.id and s.level_id = ${student1.levelId}
    where q.status = 'validated' limit 1
  `);
  const [exam1] = await db.insert(schema.attempts).values({
    publicId: newPublicId(), userId: student1.id, levelId: student1.levelId!, kind: "exam", locale: "fr", units: "metric",
    size: 20, passPercent: 75, finishedAt: new Date(), correctCount: 15,
  }).returning();
  await db.insert(schema.attemptQuestions).values({
    attemptId: exam1.id, position: 0, questionId: Number(q1.qid), variantId: Number(q1.vid), choiceOrder: [], answerChoiceId: 1, isCorrect: true, answeredAt: new Date(),
  });
  const prog1 = await getStudentProgress(hc, student1.publicId);
  check("progression : visible avec l'accord", prog1?.sharing === true);
  if (prog1?.sharing) {
    check("progression : niveau actuel de l'élève", prog1.level?.levelId === student1.levelId);
    check("progression : examen blanc et indicateur « prêt »", prog1.exams.length === 1 && prog1.exams[0].percent === 75 && prog1.exams[0].passed === true && prog1.readiness?.average === 75);
    check("progression : scores par domaine du niveau", prog1.domains.length > 0 && prog1.domains.reduce((s, d) => s + d.total, 0) === 1);
    check("progression : dernière activité", prog1.lastActivity !== null && Date.now() - prog1.lastActivity.getTime() < 60_000);
  }
  await setShareConsent(student1.id, my1[0].centerPublicId, false);
  const prog1off = await getStudentProgress(hc, student1.publicId);
  check("progression : accord retiré, aucune donnée de progression renvoyée",
    prog1off?.sharing === false && !("domains" in prog1off) && !("exams" in prog1off) && !("readiness" in prog1off) && !("level" in prog1off));
  check("progression : sans accord, l'état de l'invitation reste visible", prog1off?.invitations.length === 1 && prog1off.invitations[0].state === "activated");
  await setShareConsent(student1.id, my1[0].centerPublicId, true);
  check("progression : jamais visible par un autre centre", (await getStudentProgress(buyerCenter.id, student1.publicId)) === null);
  check("progression : élève qui n'a jamais donné d'accord", (await getStudentProgress(hc, student3.publicId))?.sharing === false);
  check("progression : compte qui n'est pas élève du centre", (await getStudentProgress(hc, buyer.publicId)) === null);

  await applyCenterDecision(adminRow.id, hostPid, "suspend", "Contrôle");
  const extSusp = await extendStudent(hc, host.id, student3.publicId, "divemaster");
  check("centre suspendu : pas de prolongation", !extSusp.ok && extSusp.reason === "not-approved");
  await applyCenterDecision(adminRow.id, hostPid, "reactivate", "");

  // --- Étape 6 : remboursement, contestation, expiration, rappels, alertes ---
  await db.execute(sql`delete from rate_limits where key like 'center:%'`);
  const rfRow = await makeUser("rembourse");
  const rf = asCurrent(rfRow);
  await applyForCenter(rf, { ...centerInput, name: "Centre Remboursé" });
  const rfPid = (await centerStatus(rf.id)).publicId;
  await applyCenterDecision(adminRow.id, rfPid, "approve", "");
  const [rfCenter] = await db.select().from(schema.diveCenters).where(eq(schema.diveCenters.publicId, rfPid));
  const rc = rfCenter.id;
  const rfList = (...names: string[]) => parseInviteList(names.map(em).join("\n"), rf.email);
  const journalOf = async (orderId: number) =>
    Number((await db.execute<{ s: number }>(sql`select coalesce(sum(quantity), 0)::int as s from center_unit_movements where order_id = ${orderId}`))[0].s);
  const lotRow = async (orderId: number) => (await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.id, orderId)))[0];
  const leftOf = (l: { packSize: number; unitsUsed: number; unitsRefunding: number; unitsRefunded: number }) => l.packSize - l.unitsUsed - l.unitsRefunding - l.unitsRefunded;

  // Lot de 10 acheté (paiement simulé), une invitation activée, une en attente.
  check("remboursement : achat d'un lot de 10", (await createCenterCheckout(rf, "divemaster", 10, "fr")).ok);
  const [rfLot] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.centerId, rc));
  await sendInvitations(rc, rf.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: rfList("rf-active", "rf-attente") });
  const rfInvs = await listCenterInvitations(rc);
  const rfTok = "tok_rf_" + newPublicId();
  await db.update(schema.centerInvitations).set({ tokenHash: hashToken(rfTok) }).where(eq(schema.centerInvitations.publicId, rfInvs.find((i) => i.email === em("rf-active"))!.publicId));
  check("remboursement : une activation avant", (await activateInvitation({ token: rfTok }, { share: false, applyLevel: true, locale: "fr" })).ok);
  const prev = await previewRefund(rc, rfLot.publicId);
  check("remboursement : aperçu, 9 unités, 9/10 du montant payé, 1 invitation annoncée", prev?.units === 9 && prev.amountCents === 14535 && prev.cancelInvitations === 1, JSON.stringify(prev));
  check("remboursement : aperçu refusé à un autre centre", (await previewRefund(hc, rfLot.publicId)) === null);
  const refund = await requestRefund(rc, rf.id, rfLot.publicId);
  check("remboursement : accepté, 9 unités, 1 invitation annulée", refund.ok && refund.units === 9 && refund.cancelled === 1, JSON.stringify(refund));
  const rfAfter = await lotRow(rfLot.id);
  check("remboursement : unités remboursées, montant enregistré, accès activé intact", rfAfter.unitsRefunded === 9 && rfAfter.unitsRefunding === 0 && rfAfter.unitsUsed === 1 && rfAfter.amountRefundedCents === 14535);
  st = await getCenterStock(rc);
  check("remboursement : stock et attente à zéro", st.divemaster.stock === 0 && st.divemaster.pending === 0);
  check("remboursement : journal du lot égal à ses unités restantes", (await journalOf(rfLot.id)) === leftOf(rfAfter), String(await journalOf(rfLot.id)));
  check("remboursement : rien de plus à rembourser", !(await requestRefund(rc, rf.id, rfLot.publicId)).ok);
  check("remboursement : l'accès activé reste ouvert", (await listCenterStudents(rc)).length === 1);

  // Après 14 jours : plus de remboursement.
  check("remboursement : achat d'un second lot", (await createCenterCheckout(rf, "divemaster", 10, "fr")).ok);
  const [rfLot2] = await db.select().from(schema.centerOrders).where(and(eq(schema.centerOrders.centerId, rc), eq(schema.centerOrders.unitsRefunded, 0)));
  await db.update(schema.centerOrders).set({ paidAt: new Date(Date.now() - 15 * DAY) }).where(eq(schema.centerOrders.id, rfLot2.id));
  check("remboursement : refusé après 14 jours", (await previewRefund(rc, rfLot2.publicId)) === null && !(await requestRefund(rc, rf.id, rfLot2.publicId)).ok);

  // Stripe refuse : les unités reviennent, les invitations ne sont pas touchées (règle 35).
  const intent = "pi_smoke_" + newPublicId();
  const [instLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: rc, tier: "instructor", packSize: 10, unitPriceCents: 1000, amountCents: 10000, currency: "eur",
    status: "paid", paidAt: new Date(), expiresAt: new Date(Date.now() + 365 * DAY), stripePaymentIntentId: intent,
  }).returning();
  await db.insert(schema.centerUnitMovements).values({ centerId: rc, orderId: instLot.id, kind: "credit", quantity: 10 });
  const eight = Array.from({ length: 8 }, (_, i) => `rf-inst-${i}`);
  check("remboursement manuel : 8 invitations moniteur", (await sendInvitations(rc, rf.id, { tier: "instructor", levelPublicId: null, locale: "fr", list: rfList(...eight) })).ok);
  const failedRefund = await requestRefund(rc, rf.id, instLot.publicId);
  const instBack = await lotRow(instLot.id);
  st = await getCenterStock(rc);
  check("remboursement refusé : échec annoncé, unités revenues au stock", !failedRefund.ok && failedRefund.reason === "failed" && instBack.unitsRefunding === 0 && st.instructor.stock === 10);
  check("remboursement refusé : invitations intactes", st.instructor.pending === 8);
  check("remboursement refusé : journal cohérent", (await journalOf(instLot.id)) === 10);

  // Remboursement fait à la main dans Stripe : webhook avec le montant cumulé (règle 36).
  const refundEvt = (id: string, cumul: number) => ({ id, type: "charge.refunded", data: { object: { payment_intent: intent, amount_refunded: cumul, refunded: cumul >= 10000 } } }) as never;
  await handleStripeEvent(refundEvt("evt_c_rf1_" + instLot.publicId, 3000));
  await handleStripeEvent(refundEvt("evt_c_rf1_" + instLot.publicId, 3000));
  await handleStripeEvent(refundEvt("evt_c_rf1b_" + instLot.publicId, 3000));
  let instL = await lotRow(instLot.id);
  st = await getCenterStock(rc);
  check("remboursement manuel : 3 unités retirées, une seule fois", instL.unitsRefunded === 3 && instL.amountRefundedCents === 3000 && st.instructor.stock === 7, `${instL.unitsRefunded} ${st.instructor.stock}`);
  check("remboursement manuel : 1 invitation en trop annulée (la plus récente)", st.instructor.pending === 7
    && (await listCenterInvitations(rc)).find((i) => i.email === em("rf-inst-7"))?.state === "cancelled");
  await handleStripeEvent(refundEvt("evt_c_rf2_" + instLot.publicId, 5000));
  instL = await lotRow(instLot.id);
  check("remboursement manuel : cumul à 5 000, 5 unités remboursées", instL.unitsRefunded === 5 && (await getCenterStock(rc)).instructor.pending === 5);
  check("remboursement manuel : journal du lot égal à ses unités restantes", (await journalOf(instLot.id)) === leftOf(instL), `${await journalOf(instLot.id)} / ${leftOf(instL)}`);
  const [candidateOrders] = await db.execute<{ n: number }>(sql`select count(*)::int as n from orders where stripe_payment_intent_id = ${intent}`);
  check("remboursement d'un lot : aucun achat candidat touché", Number(candidateOrders.n) === 0);

  // Contestation (règle 39) : unités restantes retirées, invitations en trop annulées, centre suspendu, accès ouverts gardés.
  await handleStripeEvent({ id: "evt_c_dsp_" + instLot.publicId, type: "charge.dispute.created", data: { object: { payment_intent: intent } } } as never);
  instL = await lotRow(instLot.id);
  st = await getCenterStock(rc);
  check("contestation : lot contesté, hors stock", instL.status === "disputed" && st.instructor.stock === 0);
  check("contestation : invitations en attente annulées", st.instructor.pending === 0);
  check("contestation : centre suspendu", (await centerStatus(rf.id)).status === "suspended");
  check("contestation : accès déjà activé conservé", (await listCenterStudents(rc)).length === 1);
  const [dspMove] = await db.execute<{ q: number }>(sql`select quantity as q from center_unit_movements where order_id = ${instLot.id} and kind = 'dispute'`);
  check("contestation : retrait inscrit au journal", Number(dspMove?.q) === -5);
  await applyCenterDecision(adminRow.id, rfPid, "reactivate", "");

  // Tâches de l'heure : expiration d'un lot (règle 4).
  const [expLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: rc, tier: "instructor", packSize: 3, unitPriceCents: 1000, amountCents: 3000, currency: "eur",
    status: "paid", paidAt: new Date(), expiresAt: new Date(Date.now() + 365 * DAY),
  }).returning();
  await db.insert(schema.centerUnitMovements).values({ centerId: rc, orderId: expLot.id, kind: "credit", quantity: 3 });
  await sendInvitations(rc, rf.id, { tier: "instructor", levelPublicId: null, locale: "fr", list: rfList("rf-exp-1", "rf-exp-2") });
  await db.update(schema.centerOrders).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.centerOrders.id, expLot.id));
  check("expiration : stock tombé à zéro, invitations encore en attente", (await getCenterStock(rc)).instructor.stock === 0 && (await getCenterStock(rc)).instructor.pending === 2);
  await runCenterTasks();
  check("expiration : invitations en trop annulées par la tâche", (await getCenterStock(rc)).instructor.pending === 0);
  check("expiration : unités perdues inscrites au journal", (await journalOf(expLot.id)) === 0);
  await runCenterTasks();
  const [expMoves] = await db.execute<{ n: number }>(sql`select count(*)::int as n from center_unit_movements where order_id = ${expLot.id} and kind = 'expiry'`);
  check("expiration : tâche rejouée, un seul mouvement", Number(expMoves.n) === 1);

  // Rappel à 7 jours, une seule fois, avec un second lien ; le premier reste valable.
  check("rappel : invitation envoyée", (await sendInvitations(rc, rf.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: rfList("rf-rappel") })).ok);
  const remInv = (await listCenterInvitations(rc)).find((i) => i.email === em("rf-rappel"))!;
  const firstTok = "tok_first_" + newPublicId();
  await db.update(schema.centerInvitations).set({ tokenHash: hashToken(firstTok), sentAt: new Date(Date.now() - 8 * DAY) }).where(eq(schema.centerInvitations.publicId, remInv.publicId));
  await runCenterTasks();
  const [rem1] = await db.select().from(schema.centerInvitations).where(eq(schema.centerInvitations.publicId, remInv.publicId));
  check("rappel : envoyé, avec un second jeton", !!rem1.reminderSentAt && !!rem1.reminderTokenHash && rem1.reminderTokenHash !== rem1.tokenHash);
  await runCenterTasks();
  const [rem2] = await db.select().from(schema.centerInvitations).where(eq(schema.centerInvitations.publicId, remInv.publicId));
  check("rappel : une seule fois", rem2.reminderSentAt?.getTime() === rem1.reminderSentAt?.getTime() && rem2.reminderTokenHash === rem1.reminderTokenHash);
  check("rappel : le lien du premier e-mail reste valable", (await getInvitationByToken(firstTok))?.state === "pending");
  const remTok = "tok_rem_" + newPublicId();
  await db.update(schema.centerInvitations).set({ reminderTokenHash: hashToken(remTok) }).where(eq(schema.centerInvitations.publicId, remInv.publicId));
  check("rappel : le lien du rappel ouvre la même invitation", (await getInvitationByToken(remTok))?.publicId === remInv.publicId);
  await resendInvitation(rc, rf.id, remInv.publicId);
  check("renvoi : le lien du rappel ne vaut plus", (await getInvitationByToken(remTok)) === null);

  // Alerte 30 jours avant l'expiration d'un lot qui a encore des unités (règle 5).
  const [soonLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: rc, tier: "divemaster", packSize: 5, unitPriceCents: 1000, amountCents: 5000, currency: "eur",
    status: "paid", paidAt: new Date(Date.now() - 340 * DAY), expiresAt: new Date(Date.now() + 20 * DAY),
  }).returning();
  await runCenterTasks();
  const alerted = await lotRow(soonLot.id);
  check("alerte d'expiration : envoyée et datée", !!alerted.expiryAlertSentAt);
  await runCenterTasks();
  check("alerte d'expiration : une seule fois", (await lotRow(soonLot.id)).expiryAlertSentAt?.getTime() === alerted.expiryAlertSentAt?.getTime());

  // Réglages du centre (C10) : renommage immédiat, sans repasser en validation.
  check("réglages : renommage accepté", (await updateMyCenterSettings(rf, { name: "Centre Renommé", emailLocale: "en" })) === "ok");
  const renamed = (await db.select().from(schema.diveCenters).where(eq(schema.diveCenters.id, rc)))[0];
  check("réglages : nouveau nom et langue, centre toujours validé", renamed.name === "Centre Renommé" && renamed.emailLocale === "en" && renamed.status === "approved");
  const [renameLog] = await db.execute<{ n: number }>(sql`select count(*)::int as n from audit_log where action = 'center.renamed' and target like ${"center:" + rfPid + "%"}`);
  check("réglages : ancien nom gardé au journal", Number(renameLog.n) === 1);
  check("réglages : refusés à un centre fermé", (await updateMyCenterSettings(manager, { name: "X fermé", emailLocale: "fr" })) === "not-approved");

  // Administration : unités offertes, indicateurs.
  const stockBeforeGift = (await getCenterStock(rc)).instructor.stock;
  check("unités offertes : sans motif, refusées", !(await applyGift(adminRow.id, rfPid, "instructor", 5, " ")));
  check("unités offertes : avec motif", await applyGift(adminRow.id, rfPid, "instructor", 5, "Geste commercial"));
  check("unités offertes : ajoutées au stock", (await getCenterStock(rc)).instructor.stock === stockBeforeGift + 5);
  const [giftLot] = await db.select().from(schema.centerOrders).where(and(eq(schema.centerOrders.centerId, rc), eq(schema.centerOrders.tier, "instructor"), eq(schema.centerOrders.packSize, 5), eq(schema.centerOrders.amountCents, 0)));
  check("unités offertes : jamais remboursables", (await previewRefund(rc, giftLot.publicId)) === null);
  check("unités offertes : refusées à un centre fermé", !(await applyGift(adminRow.id, pid, "instructor", 5, "Essai")));
  const kpi = await computeCenterIndicators();
  check("indicateurs : calculés", kpi.centers.total >= 3 && kpi.activation.sent >= kpi.activation.activated && kpi.packs.length > 0, JSON.stringify(kpi.centers));
  check("indicateurs : unités perdues comptées", kpi.lostUnits.some((r) => r.units >= 3));

  // --- Corrections de la revue ---
  await db.execute(sql`delete from rate_limits where key like 'center:%'`);

  // Calculs de montant : arrondi inférieur avec marge, plafond à ce qui reste remboursable.
  check("revue : 2 999 sur 10 000 font 2 unités, 3 000 en font 3", unitsForRefundedAmount({ amountCents: 10000, packSize: 10 }, 2999) === 2 && unitsForRefundedAmount({ amountCents: 10000, packSize: 10 }, 3000) === 3);
  check("revue : arrondis de nos remboursements tolérés", unitsForRefundedAmount({ amountCents: 16150, packSize: 10 }, 14535) === 9);
  check("revue : montant plafonné au reste non remboursé", refundAmountCents({ amountCents: 10000, packSize: 10, amountRefundedCents: 9500, unitsRefunding: 0 }, 5) === 500);

  // Contestation gagnée : le lot redevient payé, ses unités reviennent, le journal reste juste.
  await applyCenterDecision(adminRow.id, rfPid, "suspend", "Contrôle");
  const stockBeforeRestore = (await getCenterStock(rc)).instructor.stock;
  check("revue : contestation gagnée, lot rétabli", await restoreDisputedLot(instLot.id, adminRow.id));
  instL = await lotRow(instLot.id);
  check("revue : unités rétablies au stock", instL.status === "paid" && (await getCenterStock(rc)).instructor.stock === stockBeforeRestore + 5);
  check("revue : journal du lot rétabli juste", (await journalOf(instLot.id)) === leftOf(instL), `${await journalOf(instLot.id)} / ${leftOf(instL)}`);
  check("revue : rétablir deux fois ne fait rien", !(await restoreDisputedLot(instLot.id, adminRow.id)));
  check("revue : centre toujours suspendu", (await centerStatus(rf.id)).status === "suspended");

  // Remboursement suspendu possible : un centre suspendu peut récupérer son argent.
  const suspRefund = await requestRefund(rc, rf.id, instLot.publicId);
  check("revue : remboursement demandé par un centre suspendu, traité (refusé faute de Stripe)", !suspRefund.ok && suspRefund.reason === "failed", JSON.stringify(suspRefund));
  check("revue : journal juste après l'échec", (await journalOf(instLot.id)) === leftOf(await lotRow(instLot.id)));
  await applyCenterDecision(adminRow.id, rfPid, "reactivate", "");

  // Remboursement manuel échoué chez Stripe : montant et unités reviennent, une seule fois.
  const failEvt = (id: string, type: string) => ({ id, type, data: { object: { id: "re_smoke_" + instLot.publicId, payment_intent: intent, amount: 2000, status: "failed" } } }) as never;
  await handleStripeEvent(failEvt("evt_c_rff1_" + instLot.publicId, "charge.refund.updated"));
  await handleStripeEvent(failEvt("evt_c_rff2_" + instLot.publicId, "refund.failed"));
  instL = await lotRow(instLot.id);
  check("revue : remboursement échoué, 2 unités rendues une seule fois", instL.amountRefundedCents === 3000 && instL.unitsRefunded === 3, `${instL.amountRefundedCents} ${instL.unitsRefunded}`);
  check("revue : journal juste après le remboursement échoué", (await journalOf(instLot.id)) === leftOf(instL), `${await journalOf(instLot.id)} / ${leftOf(instL)}`);

  // Un « charge.refunded » émis avant cet échec et livré après (nouvelle tentative de Stripe) ne retire plus rien.
  const failedAt = Math.floor((await lotRow(instLot.id)).refundFailedAt!.getTime() / 1000);
  await handleStripeEvent({ id: "evt_c_late_" + instLot.publicId, type: "charge.refunded", created: failedAt - 60, data: { object: { payment_intent: intent, amount_refunded: 5000, refunded: false } } } as never);
  const lateL = await lotRow(instLot.id);
  check("audit : charge.refunded antérieur à l'échec, livré en retard, ignoré", lateL.amountRefundedCents === instL.amountRefundedCents && lateL.unitsRefunded === instL.unitsRefunded, `${lateL.amountRefundedCents} ${lateL.unitsRefunded}`);
  check("audit : journal inchangé après l'événement en retard", (await journalOf(instLot.id)) === leftOf(lateL));

  // Remboursement manuel d'un lot expiré : rien ne sort deux fois du journal.
  const expIntent = "pi_smoke_exp_" + newPublicId();
  const [expLot2] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: rc, tier: "divemaster", packSize: 4, unitPriceCents: 1000, amountCents: 4000, currency: "eur",
    status: "paid", paidAt: new Date(Date.now() - 400 * DAY), expiresAt: new Date(Date.now() - 1000), stripePaymentIntentId: expIntent,
  }).returning();
  await db.insert(schema.centerUnitMovements).values({ centerId: rc, orderId: expLot2.id, kind: "credit", quantity: 4 });
  await runCenterTasks();
  await handleStripeEvent({ id: "evt_c_exprf_" + expLot2.publicId, type: "charge.refunded", data: { object: { payment_intent: expIntent, amount_refunded: 2000, refunded: false } } } as never);
  check("revue : lot expiré remboursé, journal à zéro", (await journalOf(expLot2.id)) === 0, String(await journalOf(expLot2.id)));
  await handleStripeEvent({ id: "evt_c_expdsp_" + expLot2.publicId, type: "charge.dispute.created", data: { object: { payment_intent: expIntent } } } as never);
  check("revue : lot expiré contesté, journal à zéro", (await journalOf(expLot2.id)) === 0, String(await journalOf(expLot2.id)));
  await applyCenterDecision(adminRow.id, rfPid, "reactivate", "");

  // Activation après expiration d'un lot, avant le passage de la tâche : l'invitation en trop n'active rien.
  const [oneLot] = await db.insert(schema.centerOrders).values({
    publicId: newPublicId(), centerId: rc, tier: "divemaster", packSize: 1, unitPriceCents: 1000, amountCents: 1000, currency: "eur",
    status: "paid", paidAt: new Date(), expiresAt: new Date(Date.now() + 365 * DAY),
  }).returning();
  await db.insert(schema.centerUnitMovements).values({ centerId: rc, orderId: oneLot.id, kind: "credit", quantity: 1 });
  const dmFree = (await getCenterStock(rc)).divemaster.available;
  const lateList = Array.from({ length: dmFree }, (_, i) => `rf-late-${i}`);
  check("revue : invitations sur tout le disponible", (await sendInvitations(rc, rf.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: rfList(...lateList) })).ok);
  const lateInv = (await listCenterInvitations(rc)).find((i) => i.email === em(`rf-late-${dmFree - 1}`))!;
  const lateTok = "tok_late_" + newPublicId();
  await db.update(schema.centerInvitations).set({ tokenHash: hashToken(lateTok) }).where(eq(schema.centerInvitations.publicId, lateInv.publicId));
  await db.update(schema.centerOrders).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.centerOrders.id, oneLot.id));
  const late = await activateInvitation({ token: lateTok }, { share: false, applyLevel: true, locale: "fr" });
  check("revue : la plus récente, en trop, n'active rien", !late.ok && late.reason === "invalid", JSON.stringify(late));
  check("revue : elle est annulée", (await listCenterInvitations(rc)).find((i) => i.publicId === lateInv.publicId)?.state === "cancelled");
  const afterLate = await getCenterStock(rc);
  check("revue : attente jamais au-dessus du stock", afterLate.divemaster.pending <= afterLate.divemaster.stock, JSON.stringify(afterLate.divemaster));

  // Renvoi : limité par invitation, refusé si une autre invitation attend déjà la même adresse.
  const dupInv = (await listCenterInvitations(rc)).find((i) => i.email === em("rf-late-0"))!;
  await db.update(schema.centerInvitations).set({ status: "failed" }).where(eq(schema.centerInvitations.publicId, dupInv.publicId));
  const [dupRow] = await db.select().from(schema.centerInvitations).where(eq(schema.centerInvitations.publicId, dupInv.publicId));
  const twinPid = newPublicId();
  await db.insert(schema.centerInvitations).values({
    publicId: twinPid, centerId: rc, email: dupRow.email, emailCanonical: dupRow.emailCanonical, tier: "divemaster", locale: "fr",
    tokenHash: hashToken("tok_twin_" + twinPid), status: "pending", sentAt: new Date(), expiresAt: new Date(Date.now() + 14 * DAY),
  });
  check("revue : renvoi refusé, une autre invitation attend cette adresse", (await resendInvitation(rc, rf.id, dupInv.publicId)) === "not-found");
  const rl = (await listCenterInvitations(rc)).find((i) => i.email === em("rf-late-1"));
  if (rl) {
    const tries = [];
    for (let i = 0; i < 4; i++) tries.push(await resendInvitation(rc, rf.id, rl.publicId));
    check("revue : 3 renvois par jour, le quatrième limité", tries[3] === "limited" && tries.slice(0, 3).every((r) => r !== "limited"), tries.join(","));
  }

  // Blocage d'un gérant dont le centre attend : le centre reste en attente.
  const pendRow = await makeUser("attente-bloque");
  await applyForCenter(asCurrent(pendRow), { ...centerInput, name: "Centre En Attente" });
  await db.update(schema.users).set({ blocked: true }).where(eq(schema.users.id, pendRow.id));
  await suspendCentersOfBlockedUser(pendRow.id);
  check("revue : centre en attente d'un gérant bloqué, toujours en attente", (await centerStatus(pendRow.id)).status === "pending");

  // Fermeture : invitations annulées, unités restantes inscrites comme perdues, plus de stock.
  const clRow = await makeUser("ferme");
  const cl = asCurrent(clRow);
  await applyForCenter(cl, { ...centerInput, name: "Centre Fermé" });
  const clPid = (await centerStatus(cl.id)).publicId;
  await applyCenterDecision(adminRow.id, clPid, "approve", "");
  check("revue : achat avant fermeture", (await createCenterCheckout(cl, "divemaster", 10, "fr")).ok);
  const [clCenter] = await db.select().from(schema.diveCenters).where(eq(schema.diveCenters.publicId, clPid));
  await sendInvitations(clCenter.id, cl.id, { tier: "divemaster", levelPublicId: null, locale: "fr", list: parseInviteList(em("cl-1"), cl.email) });
  check("revue : fermeture", await closeMyCenter(cl));
  const [clLot] = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.centerId, clCenter.id));
  const clStock = await getCenterStock(clCenter.id);
  check("revue : centre fermé, stock et attente à zéro", clStock.divemaster.stock === 0 && clStock.divemaster.pending === 0, JSON.stringify(clStock.divemaster));
  check("revue : journal du lot fermé à zéro", (await journalOf(clLot.id)) === 0);
  await runCenterTasks();
  check("revue : la tâche n'inscrit pas d'expiration en plus", (await journalOf(clLot.id)) === 0);

  // Achat d'un candidat remboursé : les droits empilés après reculent d'autant.
  const candBuyer = await makeUser("cand-achat");
  const pi1 = "pi_smoke_cand1_" + newPublicId();
  const opened: { id: number; endsAt: Date }[] = [];
  for (const pi of [pi1, "pi_smoke_cand2_" + newPublicId()]) {
    const [o] = await db.insert(schema.orders).values({ publicId: newPublicId(), userId: candBuyer.id, tier: "divemaster", kind: "purchase", amountCents: 2900, currency: "eur", stripePaymentIntentId: pi, status: "paid", paidAt: new Date() }).returning();
    opened.push((await db.transaction((tx) => openEntitlement(tx, { userId: candBuyer.id, tier: "divemaster", source: "purchase", orderId: o.id })))!);
  }
  await handleStripeEvent({ id: "evt_c_cand_" + pi1, type: "charge.refunded", data: { object: { payment_intent: pi1, amount_refunded: 2900, refunded: true } } } as never);
  const [stacked] = await db.select().from(schema.entitlements).where(eq(schema.entitlements.id, opened[1].id));
  const shift = Math.round((opened[1].endsAt.getTime() - stacked.endsAt.getTime()) / DAY);
  check("revue : achat remboursé, l'accès suivant recule de 30 jours", shift === 30 && daysFromNow(stacked.endsAt) === 30, `${shift} / ${daysFromNow(stacked.endsAt)}`);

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
