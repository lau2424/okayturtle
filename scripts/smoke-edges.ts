// Cas limites de docs/16-plan-de-test.md qui n'étaient couverts par aucun script, côté couche de données :
// accès qui expire en cours de séance ou d'examen, achats simultanés, webhook en retard, deux onglets,
// format d'examen modifié pendant une épreuve, réglages changés en cours de séance, séparateur décimal, doublons,
// et e-mails de la vie du compte (bienvenue, accès ouvert, accès terminé).
// Les mêmes cas vus dans le navigateur sont dans scripts/e2e-edges.mjs.
// Lancer : npm run test:edges
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { newPublicId } from "../src/lib/ids";
import { canonicalEmail, freeQuota } from "../src/lib/config";
import { EXAM_MINUTES, EXAM_PASS_PERCENT, EXAM_QUESTIONS } from "../src/lib/exam-format";
import type { CurrentUser } from "../src/lib/dal/auth";
import { finishAttempt, getQuestionView, getResult, startExam, startPractice, submitAnswer, type QuestionView } from "../src/lib/dal/attempts";
import { openEntitlement } from "../src/lib/dal/entitlements";
import { covers, freeRemaining, getAccess } from "../src/lib/dal/access";
import { createCheckout, getOrderStatus, handleStripeEvent, paymentsMode } from "../src/lib/dal/billing";
import { notifyWelcome, sendAccessEndedEmails } from "../src/lib/dal/lifecycle-emails";
import { eraseInactiveAccounts } from "../src/lib/dal/account-erasure";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}

// Sans clé Resend, chaque e-mail est écrit dans la console : on les garde ici au lieu de les afficher.
const mails: string[] = [];
const realLog = console.log;
console.log = (...args: unknown[]) => {
  const text = args.join(" ");
  if (text.includes("[dev e-mail]")) mails.push(text);
  else realLog(...args);
};
const mailsTo = (email: string, part: string) => mails.filter((m) => m.includes(`[dev e-mail] à ${email}\n`) && m.includes(part));

const EMAILS = ["frank", "gina", "harry", "ivy", "jack", "kate", "leo", "mia", "nina", "omar", "pia", "quinn", "rosa", "sam"].map((n) => `${n}@edge.test`);
const QUOTA = freeQuota();

async function removeUser(email: string) {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!u) return;
  await db.execute(sql`delete from audit_log where actor_user_id = ${u.id}`);
  await db.execute(sql`delete from rate_limits where key in (${"attempt:create:" + u.id}, ${"answer:" + u.id}, ${"checkout:" + u.id})`);
  await db.delete(schema.entitlements).where(eq(schema.entitlements.userId, u.id));
  await db.delete(schema.orders).where(eq(schema.orders.userId, u.id));
  await db.delete(schema.users).where(eq(schema.users.id, u.id));
}

async function levelId(federation: string, tier: "divemaster" | "instructor"): Promise<number> {
  const [row] = await db.execute<{ id: number }>(sql`select l.id from levels l join federations f on f.id = l.federation_id where f.code = ${federation} and l.tier = ${tier} limit 1`);
  return Number(row.id);
}

async function makeUser(email: string): Promise<CurrentUser> {
  await removeUser(email);
  const level = await levelId("padi", "divemaster");
  const [u] = await db
    .insert(schema.users)
    .values({ publicId: newPublicId(), email, emailCanonical: canonicalEmail(email), verifiedAt: new Date(), levelId: level, units: "metric" })
    .returning();
  return { id: u.id, publicId: u.publicId, email, role: "candidate", locale: "fr", units: "metric", levelId: level };
}

const grant = (userId: number, tier: "divemaster" | "instructor") => db.transaction((tx) => openEntitlement(tx, { userId, tier, source: "admin" }));
const expireAccess = (userId: number) => db.execute(sql`update entitlements set ends_at = now() - interval '1 second' where user_id = ${userId} and ends_at > now()`);
const isQuestion = (v: unknown): v is QuestionView => !!v && typeof v === "object" && "stem" in v;
const practice = (u: CurrentUser, domainCode: string | null = null) => startPractice(u, { size: 20, domainCode, mistakes: false, locale: "fr" });

/** Répond aux n prochaines questions d'une séance. Retourne le nombre de réponses acceptées. */
async function answerSome(u: CurrentUser, attemptId: string, n: number): Promise<number> {
  for (let i = 0; i < n; i++) {
    const v = await getQuestionView(u, attemptId, null, "fr");
    if (!isQuestion(v)) return i;
    const r = await submitAnswer(u, { attemptPublicId: attemptId, position: v.position, choicePublicId: v.choices[0].id, locale: "fr" });
    if (!r.ok) return i;
  }
  return n;
}
async function answerNext(u: CurrentUser, attemptId: string, locale = "fr") {
  const v = await getQuestionView(u, attemptId, null, locale);
  if (!isQuestion(v)) throw new Error("plus de question ouverte");
  return submitAnswer(u, { attemptPublicId: attemptId, position: v.position, choicePublicId: v.choices[0].id, locale });
}
const days = (d: Date) => Math.round((d.getTime() - Date.now()) / 86_400_000);
// Fin de chaque droit, en jours à partir d'aujourd'hui. Un droit démarre toujours maintenant et finit 30 jours
// après le droit qu'il prolonge (voir newAccessWindow) : seule la date de fin dit si des jours se sont perdus.
const windows = async (userId: number) =>
  (await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, userId))).map((e) => `${e.tier}:${days(e.endsAt)}`).sort().join(" ");

const stamp = Date.now();
const stripeEvent = (type: string, key: string, order: { publicId: string; stripeSessionId: string | null }, status: "paid" | "unpaid" = "paid") => ({
  id: `evt_edge_${stamp}_${key}`, type,
  data: { object: { id: order.stripeSessionId, client_reference_id: order.publicId, payment_status: status, amount_total: 2900, currency: "eur", payment_intent: "pi_edge_" + order.publicId } },
}) as never;
const pendingOrder = async (userId: number, tier: "divemaster" | "instructor") =>
  (await db.insert(schema.orders).values({ publicId: newPublicId(), userId, tier, kind: "purchase", stripeSessionId: `cs_test_edge_${newPublicId()}` }).returning())[0];

// ================= E-mails de la vie du compte =================
async function lifecycleEmails() {
  if (process.env.RESEND_API_KEY) {
    console.log("--   e-mails de la vie du compte : non joués (une clé Resend est posée, ils partiraient pour de vrai)");
    return;
  }
  const nina = await makeUser("nina@edge.test");
  await db.update(schema.users).set({ firstName: "Nina", locale: "fr" }).where(eq(schema.users.id, nina.id));
  await notifyWelcome(nina.id);
  const welcome = mailsTo(nina.email, "Bienvenue sur Okay Turtle");
  check("e-mail de bienvenue : envoyé avec le prénom, le quota gratuit et un lien vers le tableau de bord", welcome.length === 1 && welcome[0].includes("Bonjour Nina,") && welcome[0].includes(`${QUOTA} questions sont gratuites`) && welcome[0].includes("/fr/dashboard"));

  // Accès ouvert par un achat : un e-mail, même si Stripe rejoue ou double l'événement.
  const order = await pendingOrder(nina.id, "divemaster");
  await handleStripeEvent(stripeEvent("checkout.session.completed", "nina-a", order));
  await handleStripeEvent(stripeEvent("checkout.session.completed", "nina-a", order));
  await handleStripeEvent(stripeEvent("checkout.session.async_payment_succeeded", "nina-b", order));
  const opened = mailsTo(nina.email, "Ton accès Divemaster est ouvert");
  check("e-mail d'accès ouvert : un seul pour un achat, avec la date de fin et les vœux pour l'examen", opened.length === 1 && /ouvert jusqu'au \d{1,2}\S* \S+ 20\d\d/.test(opened[0]) && opened[0].includes("Bonne chance pour ton examen"), `envoyés=${opened.length}`);

  const ended = () => mailsTo(nina.email, "Ton accès Okay Turtle est terminé");
  await sendAccessEndedEmails();
  check("e-mail de fin d'accès : rien tant que l'accès court", ended().length === 0);
  await expireAccess(nina.id);
  await sendAccessEndedEmails();
  await sendAccessEndedEmails();
  check("e-mail de fin d'accès : un seul, à la fin de l'accès, même si la tâche repasse", ended().length === 1 && ended()[0].includes("On espère que ton examen s'est bien passé") && ended()[0].includes("/fr/history"), `envoyés=${ended().length}`);
  await grant(nina.id, "divemaster");
  await expireAccess(nina.id);
  await sendAccessEndedEmails();
  check("e-mail de fin d'accès : un nouvel accès qui se termine donne un nouvel e-mail", ended().length === 2, `envoyés=${ended().length}`);
  await grant(nina.id, "divemaster");
  await db.execute(sql`update entitlements set ends_at = now() - interval '5 days' where user_id = ${nina.id} and ends_at > now()`);
  await sendAccessEndedEmails();
  check("e-mail de fin d'accès : pas d'envoi pour une fin vieille de plus de trois jours", ended().length === 2, `envoyés=${ended().length}`);

  // Deux paliers : rien tant qu'un accès reste en cours, puis un seul e-mail à la fin du dernier, en anglais ici.
  const omar = await makeUser("omar@edge.test");
  await db.update(schema.users).set({ locale: "en" }).where(eq(schema.users.id, omar.id));
  await grant(omar.id, "instructor");
  await grant(omar.id, "divemaster");
  await db.execute(sql`update entitlements set ends_at = now() - interval '1 hour' where user_id = ${omar.id} and tier = 'instructor'`);
  await sendAccessEndedEmails();
  check("e-mail de fin d'accès : rien quand un autre accès court encore", mailsTo(omar.email, "has ended").length === 0);
  await expireAccess(omar.id);
  await sendAccessEndedEmails();
  const omarEnded = mailsTo(omar.email, "Your Okay Turtle access has ended");
  check("e-mail de fin d'accès : un seul à la fin du dernier accès, dans la langue du compte", omarEnded.length === 1 && omarEnded[0].includes("Your Divemaster access has come to an end") && omarEnded[0].includes("Hi,") && omarEnded[0].includes("/en/history"), `envoyés=${omarEnded.length}`);

  const pia = await makeUser("pia@edge.test");
  await grant(pia.id, "divemaster");
  await db.update(schema.users).set({ blocked: true }).where(eq(schema.users.id, pia.id));
  await expireAccess(pia.id);
  await sendAccessEndedEmails();
  await notifyWelcome(pia.id);
  check("e-mails : rien n'est envoyé à un compte bloqué", mails.filter((m) => m.includes(pia.email)).length === 0);
}

/** Comptes inactifs depuis trois ans : effacés par le ménage, les autres gardés. */
const erasedIds: number[] = [];
async function inactiveAccounts() {
  const old = await makeUser("quinn@edge.test");
  const recent = await makeUser("rosa@edge.test");
  const paying = await makeUser("sam@edge.test");
  erasedIds.push(old.id);
  for (const u of [old, recent, paying]) {
    await db.execute(sql`update users set created_at = now() - interval '4 years', last_login_at = now() - interval '4 years', first_name = 'Edge' where id = ${u.id}`);
  }
  await db.execute(sql`update users set last_login_at = now() - interval '2 years' where id = ${recent.id}`);
  await grant(paying.id, "divemaster");
  await eraseInactiveAccounts();
  const state = async (id: number) => (await db.select().from(schema.users).where(eq(schema.users.id, id)))[0];
  const o = await state(old.id);
  check("inactivité : compte sans connexion depuis 4 ans effacé (adresse et profil)", o.email === `deleted-${old.publicId}@invalid` && o.firstName === null && o.blocked);
  check("inactivité : compte connecté il y a 2 ans gardé", (await state(recent.id)).email === "rosa@edge.test");
  check("inactivité : compte ancien avec un accès en cours gardé", (await state(paying.id)).email === "sam@edge.test");
}

async function main() {
  // ================= 1. Accès qui expire pendant un entraînement =================
  const frank = await makeUser("frank@edge.test");
  await grant(frank.id, "divemaster");
  const f1 = await practice(frank);
  if (!f1.ok) throw new Error("séance payante refusée : " + f1.reason);
  await answerSome(frank, f1.publicId, 3);
  await expireAccess(frank.id);
  check("fin d'accès en séance : l'accès est bien terminé", (await getAccess(frank.id)).tier === null);
  const afterEnd = await answerNext(frank, f1.publicId);
  check("fin d'accès en séance : la séance continue sur le quota gratuit tant qu'il en reste", afterEnd.ok && (await freeRemaining(frank.id)) === QUOTA - 4, `restant=${await freeRemaining(frank.id)}`);
  const rest = await answerSome(frank, f1.publicId, 30);
  check("fin d'accès en séance : les réponses données pendant l'accès comptent dans le quota", rest === QUOTA - 4 && (await freeRemaining(frank.id)) === 0, `acceptées=${rest}`);

  await grant(frank.id, "divemaster");
  const f2 = await practice(frank);
  if (!f2.ok) throw new Error("deuxième séance refusée : " + f2.reason);
  await answerSome(frank, f2.publicId, 2);
  await expireAccess(frank.id);
  const refused = await answerNext(frank, f2.publicId);
  check("fin d'accès en séance, quota épuisé : la réponse suivante est refusée (quota)", !refused.ok && refused.reason === "quota", refused.ok ? "acceptée" : refused.reason);
  check("fin d'accès en séance : la séance reste ouverte, rien n'est perdu", (await getResult(frank, f2.publicId, "fr")) === "open");
  check("fin d'accès : nouvelle séance refusée (quota), examen blanc verrouillé", (await practice(frank)).ok === false && (await startExam(frank, "fr")).ok === false);
  await grant(frank.id, "divemaster");
  check("accès racheté : la séance interrompue reprend", (await answerNext(frank, f2.publicId)).ok);
  await expireAccess(frank.id);
  await finishAttempt(frank, f2.publicId);
  const f2r = await getResult(frank, f2.publicId, "fr");
  check("fin d'accès : le résultat des questions répondues reste consultable", !!f2r && f2r !== "open" && f2r.total === 3, f2r && f2r !== "open" ? `total=${f2r.total}` : String(f2r));

  // ================= 2. Accès qui expire pendant un examen, et deux onglets sur un examen =================
  const gina = await makeUser("gina@edge.test");
  await grant(gina.id, "divemaster");
  const ge = await startExam(gina, "fr");
  if (!ge.ok) throw new Error("examen refusé : " + ge.reason);
  const g1 = await getQuestionView(gina, ge.publicId, 1, "fr");
  if (!isQuestion(g1)) throw new Error("arrêt");
  // Deux onglets répondent à la même question d'examen : la dernière réponse reçue l'emporte, sans doublon.
  const both = await Promise.all([0, 1].map((i) => submitAnswer(gina, { attemptPublicId: ge.publicId, position: 1, choicePublicId: g1.choices[i].id, locale: "fr" })));
  const g1b = await getQuestionView(gina, ge.publicId, 1, "fr");
  check("deux onglets, examen : deux réponses à la même question, une seule gardée", both.every((r) => r.ok) && isQuestion(g1b) && g1b.answeredCount === 1 && [g1.choices[0].id, g1.choices[1].id].includes(g1b.selectedId ?? ""));
  await submitAnswer(gina, { attemptPublicId: ge.publicId, position: 1, choicePublicId: g1.choices[2].id, locale: "fr" });
  const g1c = await getQuestionView(gina, ge.publicId, 1, "fr");
  check("deux onglets, examen : la réponse la plus récente remplace l'ancienne", isQuestion(g1c) && g1c.selectedId === g1.choices[2].id && g1c.answeredCount === 1);

  await expireAccess(gina.id);
  const g2 = await getQuestionView(gina, ge.publicId, 2, "fr");
  const lateAnswer = isQuestion(g2) ? await submitAnswer(gina, { attemptPublicId: ge.publicId, position: 2, choicePublicId: g2.choices[0].id, locale: "fr" }) : null;
  check("fin d'accès pendant un examen : l'épreuve commencée va jusqu'à son terme", !!lateAnswer && lateAnswer.ok && lateAnswer.correction === null);
  const relock = await startExam(gina, "fr");
  check("fin d'accès pendant un examen : pas de nouvel examen", !relock.ok && relock.reason === "locked");
  await finishAttempt(gina, ge.publicId);
  const ger = await getResult(gina, ge.publicId, "fr");
  check("fin d'accès pendant un examen : corrigé avec le seuil, sur toutes les questions", !!ger && ger !== "open" && ger.total === EXAM_QUESTIONS && ger.passPercent === EXAM_PASS_PERCENT && ger.passed === false);
  const closedTab = await submitAnswer(gina, { attemptPublicId: ge.publicId, position: 3, choicePublicId: g1.choices[0].id, locale: "fr" });
  check("deux onglets, examen : terminé dans un onglet, réponse refusée dans l'autre", !closedTab.ok && closedTab.reason === "closed");

  // ================= 3. Double clic sur « payer » =================
  const harry = await makeUser("harry@edge.test");
  if (paymentsMode() === "fake") {
    // Paiement simulé : chaque appel est un achat payé. Deux appels simultanés ne doivent ni se chevaucher ni perdre de jours.
    const two = await Promise.all([createCheckout(harry, "divemaster", "fr"), createCheckout(harry, "divemaster", "fr")]);
    check("deux achats payés au même instant : deux droits qui se suivent, aucun jour perdu", two.every((r) => r.ok) && (await windows(harry.id)) === "divemaster:30 divemaster:60", await windows(harry.id));
  } else {
    console.log("--   deux achats simultanés : non joué (le paiement simulé est coupé)");
  }
  // Avec Stripe, un double clic ouvre deux commandes en attente et une seule est payée.
  const ivy = await makeUser("ivy@edge.test");
  const [o1, o2] = [await pendingOrder(ivy.id, "divemaster"), await pendingOrder(ivy.id, "divemaster")];
  await Promise.all([
    handleStripeEvent(stripeEvent("checkout.session.completed", "ivy-a", o1)),
    handleStripeEvent(stripeEvent("checkout.session.async_payment_succeeded", "ivy-b", o1)),
  ]);
  check("double clic : deux commandes, une payée, deux événements simultanés, un seul droit de 30 jours", (await windows(ivy.id)) === "divemaster:30", await windows(ivy.id));
  check("double clic : la commande jamais payée reste en attente et n'ouvre rien", (await getOrderStatus(ivy, o2.publicId)) === "pending" && (await getOrderStatus(ivy, o1.publicId)) === "paid");
  await handleStripeEvent(stripeEvent("checkout.session.completed", "ivy-c", o2));
  check("les deux commandes réellement payées : la seconde prolonge, aucun jour perdu", (await windows(ivy.id)) === "divemaster:30 divemaster:60", await windows(ivy.id));

  // ================= 4. Paiement réussi, webhook en retard =================
  const jack = await makeUser("jack@edge.test");
  const late = await pendingOrder(jack.id, "divemaster");
  const lockedBefore = await startExam(jack, "fr");
  check("webhook en retard : commande en attente, aucun accès", (await getOrderStatus(jack, late.publicId)) === "pending" && (await getAccess(jack.id)).tier === null && !lockedBefore.ok && lockedBefore.reason === "locked");
  await handleStripeEvent(stripeEvent("checkout.session.completed", "jack-a", late));
  check("webhook en retard : à son arrivée, commande payée et accès ouvert", (await getOrderStatus(jack, late.publicId)) === "paid" && covers(await getAccess(jack.id), "divemaster"));
  // Paiement différé (virement, prélèvement) : la session se termine « non payée », le règlement arrive plus tard.
  const deferred = await pendingOrder(jack.id, "instructor");
  await handleStripeEvent(stripeEvent("checkout.session.completed", "jack-b", deferred, "unpaid"));
  check("paiement différé : rien n'est ouvert tant qu'il n'est pas réglé", (await getOrderStatus(jack, deferred.publicId)) === "pending" && (await getAccess(jack.id)).tier === "divemaster");
  await handleStripeEvent(stripeEvent("checkout.session.async_payment_succeeded", "jack-c", deferred));
  check("paiement différé réglé : accès ouvert", (await getOrderStatus(jack, deferred.publicId)) === "paid" && (await getAccess(jack.id)).tier === "instructor");
  const failing = await pendingOrder(jack.id, "instructor");
  const before = await windows(jack.id);
  await handleStripeEvent(stripeEvent("checkout.session.completed", "jack-d", failing, "unpaid"));
  await handleStripeEvent(stripeEvent("checkout.session.async_payment_failed", "jack-e", failing));
  check("paiement différé échoué : commande marquée, aucun droit en plus", (await getOrderStatus(jack, failing.publicId)) === "failed" && (await windows(jack.id)) === before);

  // ================= 5. Deux onglets sur la même séance d'entraînement =================
  const kate = await makeUser("kate@edge.test");
  const k1 = await practice(kate);
  if (!k1.ok) throw new Error("arrêt");
  const kv = await getQuestionView(kate, k1.publicId, null, "fr");
  if (!isQuestion(kv)) throw new Error("arrêt");
  const tabs = await Promise.all([0, 1].map((i) => submitAnswer(kate, { attemptPublicId: k1.publicId, position: kv.position, choicePublicId: kv.choices[i].id, locale: "fr" })));
  const [storedRow] = await db.execute<{ pid: string; ok: boolean }>(sql`
    select c.public_id as pid, aq.is_correct as ok from attempt_questions aq join attempts a on a.id = aq.attempt_id join choices c on c.id = aq.answer_choice_id
    where a.public_id = ${k1.publicId} and aq.position = ${kv.position}`);
  check("deux onglets : deux réponses simultanées à la même question, une seule enregistrée", tabs.every((r) => r.ok) && [kv.choices[0].id, kv.choices[1].id].includes(storedRow?.pid));
  check("deux onglets : les deux onglets reçoivent la correction de la réponse gardée", tabs.every((r) => r.ok && r.correction?.correct === storedRow?.ok));
  check("deux onglets : une seule question décomptée du quota", (await freeRemaining(kate.id)) === QUOTA - 1, `restant=${await freeRemaining(kate.id)}`);
  const stale = await submitAnswer(kate, { attemptPublicId: k1.publicId, position: kv.position, choicePublicId: kv.choices[3].id, locale: "fr" });
  const [stillRow] = await db.execute<{ pid: string }>(sql`
    select c.public_id as pid from attempt_questions aq join attempts a on a.id = aq.attempt_id join choices c on c.id = aq.answer_choice_id
    where a.public_id = ${k1.publicId} and aq.position = ${kv.position}`);
  check("deux onglets : un onglet resté sur une question déjà répondue ne change pas la réponse", stale.ok && stillRow?.pid === storedRow?.pid);
  const [tabA, tabB] = [await getQuestionView(kate, k1.publicId, null, "fr"), await getQuestionView(kate, k1.publicId, null, "fr")];
  check("deux onglets : les deux onglets sont servis de la même question suivante", isQuestion(tabA) && isQuestion(tabB) && tabA.position === tabB.position && tabA.position !== kv.position);
  await finishAttempt(kate, k1.publicId);
  const afterFinish = isQuestion(tabB) ? await submitAnswer(kate, { attemptPublicId: k1.publicId, position: tabB.position, choicePublicId: tabB.choices[0].id, locale: "fr" }) : null;
  const finishedView = await getQuestionView(kate, k1.publicId, null, "fr");
  check("deux onglets : séance terminée dans un onglet, l'autre est refusé et renvoyé au résultat", !!afterFinish && !afterFinish.ok && afterFinish.reason === "closed" && !!finishedView && "finished" in finishedView);
  // Dernière question gratuite, deux séances ouvertes dans deux onglets : une seule réponse passe.
  const k2 = await practice(kate);
  if (!k2.ok) throw new Error("arrêt");
  await answerSome(kate, k2.publicId, QUOTA - 2);
  const k3 = await practice(kate);
  const [last2, last3] = [await getQuestionView(kate, k2.publicId, null, "fr"), k3.ok ? await getQuestionView(kate, k3.publicId, null, "fr") : null];
  if (!k3.ok || !isQuestion(last2) || !isQuestion(last3)) throw new Error("arrêt : " + (k3.ok ? "vue" : k3.reason));
  const race = await Promise.all([
    submitAnswer(kate, { attemptPublicId: k2.publicId, position: last2.position, choicePublicId: last2.choices[0].id, locale: "fr" }),
    submitAnswer(kate, { attemptPublicId: k3.publicId, position: last3.position, choicePublicId: last3.choices[0].id, locale: "fr" }),
  ]);
  const passed = race.filter((r) => r.ok).length;
  check("deux onglets : dernière question gratuite, deux réponses simultanées, une seule acceptée", passed === 1 && race.some((r) => !r.ok && r.reason === "quota") && (await freeRemaining(kate.id)) === 0, `acceptées=${passed}`);

  // ================= 6. Format d'examen modifié par l'admin pendant un examen =================
  const leo = await makeUser("leo@edge.test");
  await grant(leo.id, "divemaster");
  const [format] = await db.select().from(schema.examFormats).where(eq(schema.examFormats.levelId, leo.levelId!)).limit(1);
  const parts = await db.select().from(schema.examFormatDomains).where(eq(schema.examFormatDomains.formatId, format.id));
  const le1 = await startExam(leo, "fr");
  if (!le1.ok) throw new Error("examen refusé : " + le1.reason);
  try {
    // Mêmes écritures que saveFormat (admin) : durée, seuil et répartition par thème.
    await db.update(schema.examFormats).set({ durationMinutes: 10, passPercent: 90 }).where(eq(schema.examFormats.id, format.id));
    await db.update(schema.examFormatDomains).set({ questionCount: 1 }).where(eq(schema.examFormatDomains.formatId, format.id));
    const during = await getQuestionView(leo, le1.publicId, 1, "fr");
    check("format modifié : l'examen en cours garde ses questions et sa durée", isQuestion(during) && during.total === EXAM_QUESTIONS && (during.remainingSeconds ?? 0) > 10 * 60 && (during.remainingSeconds ?? 0) <= EXAM_MINUTES * 60, isQuestion(during) ? `total=${during.total} reste=${during.remainingSeconds}s` : "");
    const le2 = await startExam(leo, "fr");
    const fresh = le2.ok ? await getQuestionView(leo, le2.publicId, 1, "fr") : null;
    check("format modifié : un nouvel examen suit le nouveau format", isQuestion(fresh) && fresh.total === parts.length && (fresh.remainingSeconds ?? 0) <= 10 * 60, isQuestion(fresh) ? `total=${fresh.total} reste=${fresh.remainingSeconds}s` : "");
    await finishAttempt(leo, le1.publicId);
    const old = await getResult(leo, le1.publicId, "fr");
    check("format modifié : l'examen commencé avant est corrigé avec son seuil d'origine", !!old && old !== "open" && old.passPercent === format.passPercent && old.total === EXAM_QUESTIONS);
    if (le2.ok) {
      await finishAttempt(leo, le2.publicId);
      const now = await getResult(leo, le2.publicId, "fr");
      check("format modifié : le nouvel examen est corrigé avec le nouveau seuil", !!now && now !== "open" && now.passPercent === 90);
    }
  } finally {
    await db.update(schema.examFormats).set({ durationMinutes: format.durationMinutes, passPercent: format.passPercent, updatedAt: format.updatedAt }).where(eq(schema.examFormats.id, format.id));
    for (const p of parts) await db.execute(sql`update exam_format_domains set question_count = ${p.questionCount} where format_id = ${p.formatId} and domain_id = ${p.domainId}`);
  }
  const [restored] = await db.execute<{ n: number }>(sql`select sum(question_count)::int as n from exam_format_domains where format_id = ${format.id}`);
  check("format d'examen remis en état après le test", Number(restored.n) === parts.reduce((s, p) => s + p.questionCount, 0));

  // ================= 7. Fédération, niveau, langue ou unités changés en cours de séance =================
  const mia = await makeUser("mia@edge.test");
  await grant(mia.id, "divemaster");
  const m0 = await practice(mia);
  if (m0.ok) await answerSome(mia, m0.publicId, QUOTA); // quota gratuit dépassé : seul l'accès payant fait encore passer une réponse
  const m1 = await practice(mia, "physics");
  if (!m1.ok) throw new Error("arrêt");
  const mv = await getQuestionView(mia, m1.publicId, null, "fr");
  const variantsOf = () => db.execute<{ position: number; variant_id: number; units: string }>(sql`
    select aq.position, aq.variant_id, v.units from attempt_questions aq join attempts a on a.id = aq.attempt_id join question_variants v on v.id = aq.variant_id
    where a.public_id = ${m1.publicId} order by aq.position`);
  const beforeChange = JSON.stringify(await variantsOf());
  const otherLevel = await levelId("cmas", "instructor");
  await db.update(schema.users).set({ levelId: otherLevel, units: "imperial", unitsSet: true, locale: "en" }).where(eq(schema.users.id, mia.id));
  const mia2: CurrentUser = { ...mia, levelId: otherLevel, units: "imperial", locale: "en" };
  const mv2 = await getQuestionView(mia2, m1.publicId, null, "en");
  check("réglages changés : la séance en cours sert la même question", isQuestion(mv) && isQuestion(mv2) && mv2.questionId === mv.questionId && mv2.position === mv.position && mv2.total === mv.total);
  check("langue changée : la question est servie dans la nouvelle langue", isQuestion(mv) && isQuestion(mv2) && mv2.translationState === "reference" && mv2.stem !== mv.stem);
  const afterRows = await variantsOf();
  check("unités changées : la séance garde les variantes tirées au départ (métriques)", JSON.stringify(afterRows) === beforeChange && afterRows.every((r) => r.units !== "imperial"));
  const [kept] = await db.select().from(schema.attempts).where(eq(schema.attempts.publicId, m1.publicId));
  check("niveau changé : la séance reste rattachée à son niveau et à ses unités d'origine", kept.levelId === mia.levelId && kept.units === "metric");
  const paidStill = isQuestion(mv2) ? await submitAnswer(mia2, { attemptPublicId: m1.publicId, position: mv2.position, choicePublicId: mv2.choices[0].id, locale: "en" }) : null;
  check("niveau changé : la séance Divemaster en cours reste couverte par l'accès Divemaster", !!paidStill && paidStill.ok && (paidStill.correction?.explanation.length ?? 0) > 20);
  const atNewLevel = await startPractice(mia2, { size: 20, domainCode: null, mistakes: false, locale: "en" });
  const examNewLevel = await startExam(mia2, "en");
  check("niveau changé : au niveau moniteur, l'accès Divemaster ne couvre plus (quota, examen verrouillé)", !atNewLevel.ok && atNewLevel.reason === "quota" && !examNewLevel.ok && examNewLevel.reason === "locked");
  await finishAttempt(mia2, m1.publicId);
  const mr = await getResult(mia2, m1.publicId, "en");
  check("réglages changés : le résultat reste celui de la séance d'origine", !!mr && mr !== "open" && mr.total === 1 && mr.federationName === "PADI", mr && mr !== "open" ? `${mr.federationName} total=${mr.total}` : "");

  // ================= 8. Séparateur décimal selon la langue =================
  // Les nombres sont écrits dans les textes : virgule décimale en français, point en anglais.
  const texts = await db.execute<{ locale: string; kind: string; key: string; text: string }>(sql`
    select t.locale, 'énoncé' as kind, q.import_key as key, t.stem as text from question_texts t join question_variants v on v.id = t.variant_id join questions q on q.id = v.question_id
      where q.status = 'validated' and t.stem ~ '\\d[.,]\\d'
    union all
    select t.locale, 'explication', q.import_key, t.explanation from question_texts t join question_variants v on v.id = t.variant_id join questions q on q.id = v.question_id
      where q.status = 'validated' and t.explanation ~ '\\d[.,]\\d'
    union all
    select ct.locale, 'proposition', q.import_key, ct.text from choice_texts ct join choices c on c.id = ct.choice_id join question_variants v on v.id = c.variant_id join questions q on q.id = v.question_id
      where q.status = 'validated' and ct.text ~ '\\d[.,]\\d'`);
  // En français, « 1.5 » est une faute ; un point entre chiffres n'est admis que dans une heure ou un rapport écrit autrement.
  const frPoint = texts.filter((t) => t.locale === "fr" && /\d\.\d/.test(t.text));
  // En anglais, la virgule entre chiffres n'est admise que comme séparateur de milliers (3,000).
  const enComma = texts.filter((t) => t.locale === "en" && /\d,\d/.test(t.text.replace(/\d{1,3}(,\d{3})+(?!\d)/g, "")));
  const sample = (rows: { key: string; kind: string; text: string }[]) => rows.slice(0, 3).map((r) => `${r.key} ${r.kind} : ${r.text.match(/.{0,18}\d[.,]\d.{0,10}/)?.[0]}`).join(" | ");
  check(`décimales : aucun point décimal dans les textes français (${texts.filter((t) => t.locale === "fr").length} textes avec décimales)`, frPoint.length === 0, frPoint.length ? `${frPoint.length} textes · ${sample(frPoint)}` : "");
  check(`décimales : aucune virgule décimale dans les textes anglais (${texts.filter((t) => t.locale === "en").length} textes avec décimales)`, enComma.length === 0, enComma.length ? `${enComma.length} textes · ${sample(enComma)}` : "");
  // Les montants affichés (prix, factures) sont vérifiés dans le navigateur : scripts/e2e-edges.mjs.

  // ================= 9. Deux questions identiques =================
  // Même énoncé anglais sur deux questions validées qui ne sont pas de la même famille : rien n'empêche de les servir
  // dans la même séance, qu'elles soient rattachées aux mêmes fédérations ou non.
  const dups = await db.execute<{ stem: string; n: number; keys: string }>(sql`
    select min(t.stem) as stem, count(distinct q.id)::int as n, string_agg(distinct q.import_key, ', ') as keys
    from question_texts t join question_variants v on v.id = t.variant_id join questions q on q.id = v.question_id
    where t.locale = 'en' and q.status = 'validated'
    group by lower(regexp_replace(t.stem, '\\s+', ' ', 'g'))
    having count(distinct q.id) > 1 and count(distinct coalesce(q.family, 'q' || q.id)) > 1`);
  check("doublons : aucun énoncé identique entre deux questions validées de familles différentes", dups.length === 0, dups.map((d) => `« ${d.stem.slice(0, 50)} » ×${d.n} : ${d.keys}`).join(" | "));
  const crossFed = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from (
      select lower(regexp_replace(t.stem, '\\s+', ' ', 'g')) as k
      from question_texts t join question_variants v on v.id = t.variant_id join questions q on q.id = v.question_id
      where t.locale = 'en' and q.status = 'validated'
      group by 1
      having count(distinct q.id) > 1
        and count(distinct (select string_agg(s.level_id::text, ',' order by s.level_id) from question_scopes s where s.question_id = q.id)) > 1
    ) x`);
  await lifecycleEmails();
  await inactiveAccounts();

  check("doublons : aucune question copiée d'une fédération à l'autre (un énoncé, plusieurs rattachements)", Number(crossFed[0].n) === 0, `${crossFed[0].n} énoncé(s)`);
}

main()
  .catch((e) => { console.error(e); failures++; })
  .finally(async () => {
    for (const e of EMAILS) await removeUser(e).catch((err) => console.log(`Ménage incomplet pour ${e} : ${String(err).split("\n")[0]}`));
    for (const id of erasedIds) await db.execute(sql`delete from users where id = ${id} and email like 'deleted-%@invalid'`);
    await db.execute(sql`delete from stripe_events where event_id like ${`evt_edge_${stamp}_%`}`);
    console.log(failures === 0 ? "\nCas limites : tous les contrôles passent." : `\n${failures} contrôle(s) en échec.`);
    process.exit(failures === 0 ? 0 : 1);
  });
