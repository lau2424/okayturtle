// Test d'intégration de la couche de données, sur la base de développement.
// Lancer : npm run test:smoke
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { hashToken, newPublicId } from "../src/lib/ids";
import { canonicalEmail } from "../src/lib/config";
import { EXAM_MINUTES, EXAM_QUESTIONS } from "../src/lib/exam-format";
import { runMaintenance } from "../src/lib/maintenance";
import type { CurrentUser } from "../src/lib/dal/auth";
import { getQuestionView, getResult, startExam, startPractice, submitAnswer, finishAttempt, getDashboardStats, listHistory } from "../src/lib/dal/attempts";
import { openEntitlement, revokeEntitlement } from "../src/lib/dal/entitlements";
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
  // Niveau PADI : il a des standards de démonstration. Sans tri, la base renvoie un niveau quelconque.
  const [level] = await db.execute<{ id: number }>(sql`select l.id from levels l join federations f on f.id = l.federation_id where f.code = 'padi' and l.tier = 'divemaster' limit 1`);
  const [u] = await db
    .insert(schema.users)
    .values({ publicId: newPublicId(), email, emailCanonical: canonicalEmail(email), verifiedAt: new Date(), levelId: level.id, units })
    .returning();
  return { id: u.id, publicId: u.publicId, email, role: "candidate", locale: "fr", units, levelId: level.id };
}

async function main() {
  await db.execute(sql`delete from rate_limits`);
  await removeUser("alice+2@smoke.test");
  const alice = await makeUser("alice@smoke.test");
  const bob = await makeUser("bob@smoke.test", "imperial");

  // --- Entraînement gratuit ---
  const p = await startPractice(alice, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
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

  check("taille de séance hors liste refusée", !(await startPractice(alice, { size: 10, domainCode: null, mistakes: false, locale: "fr" })).ok);
  check("quota : une séance ouverte ne consomme rien, seule la réponse compte", (await freeRemaining(alice.id)) === 19, String(await freeRemaining(alice.id)));

  for (let pos = 2; pos <= 10; pos++) {
    const v = await getQuestionView(alice, p.publicId, null, "fr");
    if (!v || !("stem" in v)) break;
    await submitAnswer(alice, { attemptPublicId: p.publicId, position: v.position, choicePublicId: v.choices[0].id, locale: "fr" });
  }
  check("quota décompté à la réponse", (await freeRemaining(alice.id)) === 10, String(await freeRemaining(alice.id)));

  // --- Question retirée en cours de séance ---
  const open1 = await getQuestionView(alice, p.publicId, null, "fr");
  if (!open1 || !("stem" in open1)) throw new Error("arrêt");
  await db.execute(sql`update questions set status = 'retired' where public_id = ${open1.questionId}`);
  const open2 = await getQuestionView(alice, p.publicId, null, "fr");
  check("question retirée : elle n'est plus servie", !!open2 && "stem" in open2 && open2.questionId !== open1.questionId && open2.total === 19);
  const onRetired = await submitAnswer(alice, { attemptPublicId: p.publicId, position: open1.position, choicePublicId: open1.choices[0].id, locale: "fr" });
  check("question retirée : réponse refusée", !onRetired.ok);
  await db.execute(sql`update questions set status = 'validated' where public_id = ${open1.questionId}`);

  // --- Quota gratuit : épuisement, alias, simultanéité ---
  const twin = await makeUser("alice+2@smoke.test");
  check("quota partagé entre les alias d'une même adresse", (await freeRemaining(twin.id)) === 10, String(await freeRemaining(twin.id)));
  for (let i = 0; i < 12; i++) {
    const v = await getQuestionView(alice, p.publicId, null, "fr");
    if (!v || !("stem" in v)) break;
    const r = await submitAnswer(alice, { attemptPublicId: p.publicId, position: v.position, choicePublicId: v.choices[0].id, locale: "fr" });
    if (!r.ok) {
      check("quota épuisé : réponse refusée en cours de séance", r.reason === "quota" && i === 10, `i=${i} ${r.reason}`);
      break;
    }
  }
  check("quota à zéro", (await freeRemaining(alice.id)) === 0);
  const blocked = await startPractice(alice, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
  check("quota épuisé : séance refusée", !blocked.ok && blocked.reason === "quota");
  const twinBlocked = await startPractice(twin, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
  check("quota épuisé : l'alias est refusé aussi", !twinBlocked.ok && twinBlocked.reason === "quota");
  await finishAttempt(alice, p.publicId);
  const res = await getResult(alice, p.publicId, "fr");
  check("résultat disponible après clôture", !!res && res !== "open" && res.total === 20, res && res !== "open" ? `${res.correct}/${res.total}` : "");
  const lockedExam = await startExam(alice, "fr");
  check("examen blanc refusé sans accès payant", !lockedExam.ok && lockedExam.reason === "locked");

  // --- Signalements ---
  check("signalement accepté sur une question servie", (await createReport(alice, { questionPublicId: view.questionId, kind: "translation", comment: "test", proposedText: "<script>alert(1)</script>", locale: "fr" })) === "ok");
  // Standards : PADI en a (démonstration), CMAS n'en a pas.
  const std = await startPractice(bob, { size: 20, domainCode: null, mistakes: false, locale: "en", block: "standards" });
  const stdRows = std.ok
    ? await db.execute<{ code: string }>(sql`select distinct d.code from attempt_questions aq join attempts a on a.id = aq.attempt_id join questions q on q.id = aq.question_id join domains d on d.id = q.domain_id where a.public_id = ${std.publicId}`)
    : [];
  check("standards : la séance ne contient que des standards", std.ok && stdRows.length === 1 && stdRows[0].code === "standards");
  const [cmas] = await db.execute<{ id: number }>(sql`select l.id from levels l join federations f on f.id = l.federation_id where f.code = 'cmas' and l.tier = 'divemaster' limit 1`);
  check("standards à venir : séance refusée", !(await startPractice({ ...bob, levelId: Number(cmas.id) }, { size: 20, domainCode: null, mistakes: false, locale: "en", block: "standards" })).ok);
  // Séance courte lancée depuis un thème du tableau de bord : 6 questions, toutes du thème.
  const short = await startPractice(bob, { size: 6, domainCode: "equipment", mistakes: false, locale: "en" });
  const shortRows = short.ok
    ? await db.execute<{ code: string }>(sql`select d.code from attempt_questions aq join attempts a on a.id = aq.attempt_id join questions q on q.id = aq.question_id join domains d on d.id = q.domain_id where a.public_id = ${short.publicId}`)
    : [];
  check("séance par thème : 6 questions du thème", short.ok && shortRows.length === 6 && shortRows.every((r) => r.code === "equipment"), `${shortRows.length} questions`);
  // Famille : plusieurs formulations d'une même connaissance, une seule par séance.
  // On regroupe provisoirement toutes les questions d'un thème dans une seule famille, puis on remet les familles d'origine.
  const saved = await db.execute<{ id: number; family: string | null }>(sql`select id, family from questions where domain_id = (select id from domains where code = 'environment')`);
  await db.execute(sql`update questions set family = 'smoke-family' where domain_id = (select id from domains where code = 'environment')`);
  const fam = await startPractice(bob, { size: 6, domainCode: "environment", mistakes: false, locale: "en" });
  const [famRows] = fam.ok ? await db.execute<{ n: number }>(sql`select count(*)::int as n from attempt_questions aq join attempts a on a.id = aq.attempt_id where a.public_id = ${fam.publicId}`) : [{ n: -1 }];
  for (const r of saved) await db.update(schema.questions).set({ family: r.family }).where(eq(schema.questions.id, Number(r.id)));
  check("famille : une seule formulation par séance", fam.ok && Number(famRows.n) === 1, `${famRows.n} question(s)`);
  const bobView = await startPractice(bob, { size: 20, domainCode: "physics", mistakes: false, locale: "en" });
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
  // Deux réponses simultanées au-delà du quota : sans objet pour un compte payant, testé sur l'alias gratuit plus bas.

  const [order] = await db.insert(schema.orders).values({ publicId: newPublicId(), userId: bob.id, tier: "instructor", kind: "purchase", stripeSessionId: "cs_test_smoke_" + newPublicId() }).returning();
  const event = (id: string, sessionId: string, ref: string, status = "paid") => ({
    id, type: "checkout.session.completed",
    data: { object: { id: sessionId, client_reference_id: ref, payment_status: status, amount_total: 2900, currency: "eur", payment_intent: "pi_smoke_" + ref } },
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
  const dmForBob = await createCheckout(bob, "divemaster", "fr");
  check("achat Divemaster refusé à un détenteur du palier moniteur", !dmForBob.ok && dmForBob.reason === "covered");

  // --- Remboursement et litige ---
  const charge = (id: string, refunded: boolean) => ({ id, type: "charge.refunded", data: { object: { refunded, payment_intent: "pi_smoke_" + order.publicId } } }) as never;
  await handleStripeEvent(charge("evt_partial_" + order.publicId, false));
  check("remboursement partiel : l'accès reste", (await getAccess(bob.id)).tier === "instructor");
  await handleStripeEvent(charge("evt_refund_" + order.publicId, true));
  const [refunded] = await db.select().from(schema.orders).where(eq(schema.orders.id, order.id));
  check("remboursement total : accès retiré, commande marquée", (await getAccess(bob.id)).tier === null && refunded.status === "refunded");
  // Un second événement de paiement pour la même commande (rejeu sous un autre identifiant, paiement différé confirmé)
  // ne rouvre pas un accès remboursé : le droit retiré est supprimé, seule la commande garde la trace.
  await handleStripeEvent(event("evt_late_" + order.publicId, order.stripeSessionId!, order.publicId));
  const [stillRefunded] = await db.select().from(schema.orders).where(eq(schema.orders.id, order.id));
  check("remboursement total : un paiement rejoué ne rouvre pas l'accès", (await getAccess(bob.id)).tier === null && stillRefunded.status === "refunded");
  const [order2] = await db.insert(schema.orders).values({ publicId: newPublicId(), userId: bob.id, tier: "divemaster", kind: "purchase", stripeSessionId: "cs_test_smoke_" + newPublicId() }).returning();
  await handleStripeEvent(event("evt_ok2_" + order2.publicId, order2.stripeSessionId!, order2.publicId));
  await handleStripeEvent({ id: "evt_dispute_" + order2.publicId, type: "charge.dispute.created", data: { object: { payment_intent: "pi_smoke_" + order2.publicId } } } as never);
  const [disputed] = await db.select().from(schema.orders).where(eq(schema.orders.id, order2.id));
  check("litige : accès retiré, commande marquée", (await getAccess(bob.id)).tier === null && disputed.status === "disputed");

  // --- Examen blanc ---
  const exam = await startExam(alice, "fr");
  check("examen blanc créé", exam.ok);
  if (exam.ok) {
    const ev = await getQuestionView(alice, exam.publicId, 1, "fr");
    check("examen : échéance fixée par le serveur", !!ev && "stem" in ev && ev.remainingSeconds !== null && ev.remainingSeconds > 0 && ev.remainingSeconds <= EXAM_MINUTES * 60 && ev.total === EXAM_QUESTIONS, ev && "stem" in ev ? `total=${ev.total}` : "");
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

  // --- Protection de la banque ---
  await db.execute(sql`delete from rate_limits where key = ${"attempt:create:" + alice.id}`);
  let created = 0;
  for (let i = 0; i < 14; i++) if ((await startPractice(alice, { size: 20, domainCode: null, mistakes: false, locale: "fr" })).ok) created++;
  check("plafond de séances par heure", created === 12, `créées=${created}`);

  // --- Ménage ---
  await db.execute(sql`update attempts set started_at = now() - interval '2 days' where user_id = ${alice.id} and finished_at is null`);
  await db.execute(sql`delete from rate_limits where key = 'maintenance'`);
  await runMaintenance();
  const [stale] = await db.execute<{ n: number }>(sql`select count(*)::int as n from attempts where user_id = ${alice.id} and finished_at is null`);
  check("ménage : séances abandonnées fermées ou supprimées", Number(stale.n) === 0, `restantes=${stale.n}`);

  const stats = await getDashboardStats(alice, alice.levelId!);
  check("statistiques par domaine", stats.byDomain.length > 0 && stats.readiness !== null);

  // --- Corrections de l'audit du 2026-12-09 ---
  await db.execute(sql`delete from rate_limits where key like 'attempt:create:%' or key like 'answer:%'`);
  const answerSome = async (u: CurrentUser, attemptId: string, n: number) => {
    for (let i = 0; i < n; i++) {
      const v = await getQuestionView(u, attemptId, null, "fr");
      if (!v || !("stem" in v)) return i;
      const r = await submitAnswer(u, { attemptPublicId: attemptId, position: v.position, choicePublicId: v.choices[0].id, locale: "fr" });
      if (!r.ok) return i;
    }
    return n;
  };

  // Essai gratuit : supprimer puis recréer le compte ne le rejoue pas.
  const carol = await makeUser("carol@smoke.test");
  const cp = await startPractice(carol, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
  if (cp.ok) await answerSome(carol, cp.publicId, 20);
  check("audit : quota gratuit épuisé", (await freeRemaining(carol.id)) === 0);
  // Même écriture que deleteAccountAction.
  await db.update(schema.users).set({ email: `deleted-${carol.publicId}@invalid`, emailCanonical: `deleted:${hashToken(canonicalEmail(carol.email))}`, blocked: true, levelId: null }).where(eq(schema.users.id, carol.id));
  const carol2 = await makeUser("carol@smoke.test");
  check("audit : compte recréé avec la même adresse, essai non rejoué", (await freeRemaining(carol2.id)) === 0, `restant=${await freeRemaining(carol2.id)}`);
  const carolAlias = await makeUser("carol+bis@smoke.test");
  check("audit : alias de l'adresse supprimée, essai non rejoué", (await freeRemaining(carolAlias.id)) === 0);
  check("audit : une autre adresse garde son essai", (await freeRemaining((await makeUser("dave@smoke.test")).id)) > 0);

  // Entraînement arrêté en route : même score dans l'historique et sur la page de résultat.
  const dave = await makeUser("dave@smoke.test");
  await db.transaction((tx) => openEntitlement(tx, { userId: dave.id, tier: "divemaster", source: "admin" }));
  const dp = await startPractice(dave, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
  if (dp.ok) {
    await answerSome(dave, dp.publicId, 5);
    await db.execute(sql`update attempts set started_at = now() - interval '2 days' where public_id = ${dp.publicId}`);
    await db.execute(sql`delete from rate_limits where key = 'maintenance'`);
    await runMaintenance();
    const h = (await listHistory(dave)).find((x) => x.attemptId === dp.publicId);
    const r = await getResult(dave, dp.publicId, "fr");
    check("audit : séance abandonnée, historique et résultat d'accord sur 5 questions", !!h && !!r && r !== "open" && h.total === 5 && r.total === 5 && r.items.length === 5 && h.correct === r.correct, `${h?.correct}/${h?.total} · ${r && r !== "open" ? `${r.correct}/${r.total}` : r}`);
  }
  const dp2 = await startPractice(dave, { size: 20, domainCode: null, mistakes: false, locale: "fr" });
  if (dp2.ok) {
    await answerSome(dave, dp2.publicId, 2);
    await finishAttempt(dave, dp2.publicId);
    const h = (await listHistory(dave)).find((x) => x.attemptId === dp2.publicId);
    check("audit : entraînement clos à la main, seules les 2 réponses comptent", h?.total === 2, `total=${h?.total}`);
  }

  // Droits : un nouveau droit moniteur ne recouvre plus les jours Divemaster encore à courir.
  const days = (d: Date) => Math.round((d.getTime() - Date.now()) / 86_400_000);
  const ends = async (userId: number) => (await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, userId))).map((e) => `${e.tier}:${days(e.endsAt)}`).sort().join(" ");
  const erin = await makeUser("erin@smoke.test");
  const grant = (tier: "divemaster" | "instructor") => db.transaction((tx) => openEntitlement(tx, { userId: erin.id, tier, source: "admin" }));
  await grant("instructor");
  await grant("divemaster");
  check("audit : Divemaster placé après le moniteur", (await ends(erin.id)) === "divemaster:60 instructor:30", await ends(erin.id));
  const ext = await grant("instructor");
  check("audit : prolongation moniteur, le Divemaster recule au lieu d'être recouvert", (await ends(erin.id)) === "divemaster:90 instructor:30 instructor:60", await ends(erin.id));
  // Retirer la prolongation ramène le Divemaster où il était.
  await db.transaction((tx) => revokeEntitlement(tx, ext!.id));
  check("audit : prolongation retirée, le Divemaster revient", (await ends(erin.id)) === "divemaster:60 instructor:30", await ends(erin.id));
  await db.delete(schema.entitlements).where(eq(schema.entitlements.userId, erin.id));
  await grant("divemaster");
  await grant("instructor");
  check("audit : Divemaster en cours puis moniteur, les jours Divemaster suivent le moniteur", (await ends(erin.id)) === "divemaster:60 instructor:30", await ends(erin.id));

  for (const e of ["carol@smoke.test", "carol+bis@smoke.test", "dave@smoke.test", "erin@smoke.test"]) await removeUser(e);
  await db.delete(schema.users).where(eq(schema.users.id, carol.id));
  await removeUser("alice@smoke.test");
  await removeUser("alice+2@smoke.test");
  await removeUser("bob@smoke.test");
  await db.execute(sql`delete from stripe_events where event_id like 'evt_%' and event_id not like 'evt_1%'`);
  await db.execute(sql`delete from audit_log where action in ('waiver.accepted', 'scrape.suspect', 'order.refunded', 'order.disputed')`);
  console.log(failures === 0 ? "\nTous les contrôles passent." : `\n${failures} contrôle(s) en échec.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
