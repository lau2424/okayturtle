// Test d'intégration de la couche de données, sur la base de développement.
// Lancer : npm run test:smoke
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { newPublicId } from "../src/lib/ids";
import type { CurrentUser } from "../src/lib/dal/auth";
import { getQuestionView, getResult, startExam, startPractice, submitAnswer, finishAttempt, getDashboardStats } from "../src/lib/dal/attempts";
import { covers, freeRemaining, getAccess } from "../src/lib/dal/access";
import { createCheckout, handleStripeEvent } from "../src/lib/dal/billing";
import { createReport } from "../src/lib/dal/reports";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}

async function removeUser(email: string) {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!u) return;
  await db.delete(schema.entitlements).where(eq(schema.entitlements.userId, u.id));
  await db.delete(schema.orders).where(eq(schema.orders.userId, u.id));
  await db.delete(schema.users).where(eq(schema.users.id, u.id));
}

async function makeUser(email: string, units: "metric" | "imperial" = "metric"): Promise<CurrentUser> {
  await removeUser(email);
  const [level] = await db.select().from(schema.levels).where(eq(schema.levels.tier, "divemaster")).limit(1);
  const [u] = await db.insert(schema.users).values({ publicId: newPublicId(), email, levelId: level.id, units }).returning();
  return { id: u.id, publicId: u.publicId, email, role: "candidate", locale: "fr", units, levelId: level.id };
}

async function main() {
  await db.execute(sql`delete from rate_limits`);
  const alice = await makeUser("alice@smoke.test");
  const bob = await makeUser("bob@smoke.test", "imperial");

  // --- Entraînement gratuit ---
  const p = await startPractice(alice, { size: 10, domainCode: null, mistakes: false, locale: "fr" });
  check("séance gratuite créée", p.ok);
  if (!p.ok) throw new Error("arrêt");
  const view = await getQuestionView(alice, p.publicId, null, "fr");
  const isView = !!view && "stem" in view;
  check("vue de question servie", isView);
  if (!view || !("stem" in view)) throw new Error("arrêt");
  const raw = JSON.stringify(view);
  check("aucune correction avant réponse", view.correction === null && !raw.includes("explanation\":\""));
  check("aucun identifiant interne dans la vue", !/"(id|variantId|questionId)":\d/.test(raw));
  check("texte français servi", view.translationState === "machine");
  check("4 propositions", view.choices.length === 4);

  // --- Contrôle d'accès croisé ---
  check("Bob ne lit pas la séance d'Alice", (await getQuestionView(bob, p.publicId, null, "fr")) === null);
  const stolen = await submitAnswer(bob, { attemptPublicId: p.publicId, position: 1, choicePublicId: view.choices[0].id, locale: "fr" });
  check("Bob ne répond pas à la place d'Alice", !stolen.ok);
  check("Bob ne lit pas le résultat d'Alice", (await getResult(bob, p.publicId, "fr")) === null);
  check("Bob ne clôt pas la séance d'Alice", (await finishAttempt(bob, p.publicId)) === false);

  // --- Réponses ---
  const a1 = await submitAnswer(alice, { attemptPublicId: p.publicId, position: 1, choicePublicId: view.choices[0].id, locale: "fr" });
  check("réponse acceptée avec correction", a1.ok && a1.correction !== null && a1.correction.explanation.length > 20);
  const again = await submitAnswer(alice, { attemptPublicId: p.publicId, position: 1, choicePublicId: view.choices[1].id, locale: "fr" });
  const [row1] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from attempt_questions aq join attempts a on a.id = aq.attempt_id
    join choices c on c.id = aq.answer_choice_id
    where a.public_id = ${p.publicId} and aq.position = 1 and c.public_id = ${view.choices[0].id}`);
  check("double envoi : la première réponse est conservée", again.ok && Number(row1.n) === 1);
  const foreign = await submitAnswer(alice, { attemptPublicId: p.publicId, position: 2, choicePublicId: view.choices[0].id, locale: "fr" });
  check("proposition d'une autre question refusée", !foreign.ok);

  for (let pos = 2; pos <= 10; pos++) {
    const v = await getQuestionView(alice, p.publicId, null, "fr");
    if (!v || !("stem" in v)) break;
    await submitAnswer(alice, { attemptPublicId: p.publicId, position: v.position, choicePublicId: v.choices[0].id, locale: "fr" });
  }
  const res = await getResult(alice, p.publicId, "fr");
  check("résultat disponible après la dernière réponse", !!res && res !== "open" && res.total === 10, res && res !== "open" ? `${res.correct}/${res.total}` : "");

  // --- Quota gratuit ---
  check("quota décompté", (await freeRemaining(alice.id)) === 10, String(await freeRemaining(alice.id)));
  await startPractice(alice, { size: 10, domainCode: null, mistakes: false, locale: "fr" });
  const blocked = await startPractice(alice, { size: 10, domainCode: null, mistakes: false, locale: "fr" });
  check("quota épuisé : séance refusée", !blocked.ok && blocked.reason === "quota");
  const lockedExam = await startExam(alice, "fr");
  check("examen blanc refusé sans accès payant", !lockedExam.ok && lockedExam.reason === "locked");

  // --- Signalements ---
  check("signalement accepté sur une question servie", (await createReport(alice, { questionPublicId: view.questionId, kind: "translation", comment: "test", proposedText: "<script>alert(1)</script>", locale: "fr" })) === "ok");
  const bobView = await startPractice(bob, { size: 10, domainCode: "physics", mistakes: false, locale: "en" });
  if (bobView.ok) {
    const bv = await getQuestionView(bob, bobView.publicId, null, "en");
    check("unités impériales pour Bob", !!bv && "stem" in bv && (/\bft\b|cu ft|ata/.test(bv.stem + bv.choices.map((c) => c.text).join(" ")) || !/\d/.test(bv.stem)));
    check("version anglaise = référence", !!bv && "stem" in bv && bv.translationState === "reference");
  }

  // --- Paiement simulé et webhook ---
  const pay = await createCheckout(alice, "divemaster", "fr");
  check("paiement simulé (mode développement)", pay.ok);
  const access = await getAccess(alice.id);
  check("accès Divemaster ouvert", access.tier === "divemaster" && covers(access, "divemaster") && !covers(access, "instructor"));

  const [order] = await db.insert(schema.orders).values({ publicId: newPublicId(), userId: bob.id, tier: "instructor", kind: "purchase", stripeSessionId: "cs_test_smoke_" + newPublicId() }).returning();
  const event = (id: string, sessionId: string, ref: string, status = "paid") => ({
    id, type: "checkout.session.completed",
    data: { object: { id: sessionId, client_reference_id: ref, payment_status: status, amount_total: 2900, currency: "eur" } },
  }) as never;
  await handleStripeEvent(event("evt_wrong_" + order.publicId, "cs_test_autre", order.publicId));
  check("webhook : session Stripe qui ne correspond pas, aucun accès", (await getAccess(bob.id)).tier === null);
  await handleStripeEvent(event("evt_unpaid_" + order.publicId, order.stripeSessionId!, order.publicId, "unpaid"));
  check("webhook : paiement non réglé, aucun accès", (await getAccess(bob.id)).tier === null);
  const evtId = "evt_ok_" + order.publicId;
  await handleStripeEvent(event(evtId, order.stripeSessionId!, order.publicId));
  await handleStripeEvent(event(evtId, order.stripeSessionId!, order.publicId));
  await handleStripeEvent(event("evt_dup_" + order.publicId, order.stripeSessionId!, order.publicId));
  const [ents] = await db.execute<{ n: number }>(sql`select count(*)::int as n from entitlements where user_id = ${bob.id}`);
  check("webhook : rejeu et doublon, un seul droit créé", Number(ents.n) === 1, `droits=${ents.n}`);
  check("le palier moniteur couvre le palier Divemaster", covers(await getAccess(bob.id), "divemaster"));

  // --- Examen blanc ---
  const exam = await startExam(alice, "fr");
  check("examen blanc créé", exam.ok);
  if (exam.ok) {
    const ev = await getQuestionView(alice, exam.publicId, 1, "fr");
    check("examen : échéance fixée par le serveur", !!ev && "stem" in ev && ev.deadlineAt !== null && ev.total === 12, ev && "stem" in ev ? `total=${ev.total}` : "");
    if (ev && "stem" in ev) {
      const ea = await submitAnswer(alice, { attemptPublicId: exam.publicId, position: 1, choicePublicId: ev.choices[0].id, locale: "fr" });
      check("examen : aucune correction renvoyée pendant l'épreuve", ea.ok && ea.correction === null);
      const ev2 = await getQuestionView(alice, exam.publicId, 1, "fr");
      check("examen : la vue ne contient pas de correction", !!ev2 && "stem" in ev2 && ev2.correction === null && ev2.selectedId === ev.choices[0].id);
    }
    check("examen : résultat fermé tant que l'épreuve est ouverte", (await getResult(alice, exam.publicId, "fr")) === "open");
    // Échéance dépassée : la réponse est refusée et l'examen est clos.
    await db.execute(sql`update attempts set deadline_at = now() - interval '1 second' where public_id = ${exam.publicId}`);
    const late = await submitAnswer(alice, { attemptPublicId: exam.publicId, position: 2, choicePublicId: "x".repeat(22), locale: "fr" });
    check("examen : réponse après l'échéance refusée", !late.ok && late.reason === "closed");
    const er = await getResult(alice, exam.publicId, "fr");
    check("examen : clos et corrigé avec le seuil", !!er && er !== "open" && er.passPercent === 75 && er.passed === false);
  }

  const stats = await getDashboardStats(alice, alice.levelId!);
  check("statistiques par domaine", stats.byDomain.length > 0 && stats.readiness !== null);

  await removeUser("alice@smoke.test");
  await removeUser("bob@smoke.test");
  await db.execute(sql`delete from stripe_events where event_id like 'evt_%' and event_id not like 'evt_1%'`);
  await db.execute(sql`delete from audit_log where action in ('waiver.accepted', 'scrape.suspect')`);
  console.log(failures === 0 ? "\nTous les contrôles passent." : `\n${failures} contrôle(s) en échec.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
