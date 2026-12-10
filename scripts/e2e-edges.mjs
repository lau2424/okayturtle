// Cas limites de docs/16-plan-de-test.md joués dans un vrai navigateur, sur le serveur de développement :
// deux onglets sur la même séance, perte de réseau au milieu d'une question, accès qui expire en cours de séance,
// paiement dont le webhook tarde, double clic sur « payer », suppression d'un compte payant, deux liens de connexion
// demandés coup sur coup, prix selon la langue. Les mêmes règles côté couche de données : scripts/smoke-edges.ts.
// Les comptes sont créés en base avec leur session ; les liens de connexion testés viennent des vrais e-mails du journal.
// Usage : node --env-file=.env.local scripts/e2e-edges.mjs [journal du serveur]
import { chromium } from "playwright";
import postgres from "postgres";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const LOG = process.argv[2] || ".next/dev/logs/next-development.log";
if (!existsSync(LOG)) {
  console.error(`Journal du serveur introuvable : ${LOG}. Lance « npm run dev » ou donne le chemin du journal.`);
  process.exit(2);
}
const sql = postgres(process.env.DATABASE_URL, { max: 2 });
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
const hash = (t) => createHash("sha256").update(t).digest("hex");
const publicId = () => randomBytes(16).toString("base64url");
// Next pose son propre élément role="alert" (annonce de navigation) : seuls les messages du contenu comptent.
const alerts = (page) => page.locator("main [role=alert]");
const plain = (s) => (s ?? "").replace(/[  ]/g, " ");
const problems = [];
const watch = (page) => {
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
  return page;
};

// --- E-mails du journal : seuls ceux écrits après le lancement du script comptent. ---
const logStart = statSync(LOG).size;
function loginMails(address) {
  return readFileSync(LOG).subarray(logStart).toString("utf8").split("\n").flatMap((line) => {
    let m; try { m = JSON.parse(line).message; } catch { m = line; }
    if (typeof m !== "string" || !m.includes(`[dev e-mail] à ${address}\n`) || !m.includes("lien de connexion")) return [];
    return [m.match(/https?:\/\/\S+token=[A-Za-z0-9_-]+/)?.[0]].filter(Boolean);
  });
}
/** Nombre d'e-mails écrits pour cette adresse dont le texte contient `part` (après une courte attente). */
async function countMails(address, part, wait = 1200) {
  await new Promise((r) => setTimeout(r, wait));
  return readFileSync(LOG).subarray(logStart).toString("utf8").split("\n").filter((line) => {
    let m; try { m = JSON.parse(line).message; } catch { m = line; }
    return typeof m === "string" && m.includes(`[dev e-mail] à ${address}\n`) && m.includes(part);
  }).length;
}
async function waitLoginMail(address, n) {
  for (let i = 0; i < 40; i++) {
    const list = loginMails(address);
    if (list.length >= n) return list[n - 1];
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

const stamp = Date.now();
const mail = (name) => `e2e-edge-${name}-${stamp}@flow.test`;
const userIds = [];
let browser;

/** Compte confirmé, au niveau PADI Divemaster, avec sa session ouverte dans un nouveau contexte de navigateur. */
async function makeUser(name, { paid = false, answered = 0 } = {}) {
  const email = mail(name);
  const [u] = await sql`insert into users (public_id, email, email_canonical, verified_at, locale, profile_asked_at, level_id)
    values (${publicId()}, ${email}, ${email}, now(), 'fr', now(),
      (select l.id from levels l join federations f on f.id = l.federation_id where f.code = 'padi' and l.tier = 'divemaster' limit 1))
    returning id, level_id`;
  userIds.push(u.id);
  if (paid) await sql`insert into entitlements (user_id, tier, source, starts_at, ends_at) values (${u.id}, 'divemaster', 'admin', now() - interval '1 day', now() + interval '29 days')`;
  if (answered > 0) {
    // Séance déjà faite : le quota gratuit est consommé sans passer par vingt clics.
    const [a] = await sql`insert into attempts (public_id, user_id, level_id, kind, locale, units, size, finished_at, correct_count)
      values (${publicId()}, ${u.id}, ${u.level_id}, 'practice', 'fr', 'metric', ${answered}, now(), 0) returning id`;
    await sql`insert into attempt_questions (attempt_id, position, question_id, variant_id, choice_order, answer_choice_id, is_correct, answered_at)
      select ${a.id}, row_number() over (), x.qid, x.vid, array(select c.id from choices c where c.variant_id = x.vid order by c.position),
        (select c.id from choices c where c.variant_id = x.vid order by c.position limit 1), false, now()
      from (select q.id as qid, v.id as vid from questions q join question_variants v on v.question_id = q.id and v.units = 'any' where q.status = 'validated' limit ${answered}) x`;
  }
  const token = randomBytes(32).toString("base64url");
  await sql`insert into sessions (user_id, token_hash, expires_at) values (${u.id}, ${hash(token)}, now() + interval '1 day')`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  await ctx.addCookies([{ name: "ot_session", value: token, url: BASE, httpOnly: true, sameSite: "Lax" }]);
  return { id: u.id, email, ctx, page: watch(await ctx.newPage()) };
}

const answer = async (page, index) => {
  await page.getByRole("radio").nth(index).click();
  await page.getByRole("button", { name: "Vérifier ma réponse" }).click();
};
const explained = (page) => page.getByText("Explication", { exact: true }).first().waitFor({ timeout: 8000 });
const storedChoice = async (attemptId, position) =>
  (await sql`select c.public_id from attempt_questions aq join attempts a on a.id = aq.attempt_id join choices c on c.id = aq.answer_choice_id
    where a.public_id = ${attemptId} and aq.position = ${position}`)[0]?.public_id ?? null;

try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

  // ==== 1. Deux onglets sur la même séance =====================================================
  const a = await makeUser("seance", { paid: true, answered: 20 });
  const tab1 = a.page;
  await tab1.goto(BASE + "/fr/practice");
  await tab1.getByRole("button", { name: /Commencer/ }).click();
  await tab1.waitForURL("**/fr/attempt/*");
  const attemptUrl = tab1.url().split("?")[0];
  const attemptId = attemptUrl.split("/").pop();
  const tab2 = watch(await a.ctx.newPage());
  await tab2.goto(attemptUrl);
  const sameStem = (await tab1.locator("h1").textContent()) === (await tab2.locator("h1").textContent());
  ok("deux onglets : la même question dans les deux onglets", sameStem);
  const firstChoice = await tab1.getByRole("radio").nth(0).getAttribute("data-choice");
  await answer(tab1, 0);
  await explained(tab1);
  // Le second onglet est resté sur la question : il répond autre chose.
  await answer(tab2, 1);
  const tab2Explained = await explained(tab2).then(() => true, () => false);
  ok("deux onglets : le second onglet reçoit la correction, sans message d'erreur", tab2Explained && (await alerts(tab2).count()) === 0);
  ok("deux onglets : la première réponse est celle qui reste enregistrée", (await storedChoice(attemptId, 1)) === firstChoice);
  const verdict = (page) => page.locator(".verdict-title").textContent();
  ok("deux onglets : même verdict affiché dans les deux onglets", (await verdict(tab1)) === (await verdict(tab2)), `${await verdict(tab1)} / ${await verdict(tab2)}`);
  await tab2.getByRole("button", { name: "Question suivante" }).click();
  await tab2.waitForURL("**n=2");
  await tab1.reload();
  ok("deux onglets : après rechargement, les deux onglets sont à la question 2", (await tab1.locator("h1").textContent()) === (await tab2.locator("h1").textContent()) && (await tab1.textContent("main")).includes("Question 2"));

  // ==== 2. Perte de réseau au milieu d'une question ============================================
  const stemBefore = await tab1.locator("h1").textContent();
  const offlineChoice = await tab1.getByRole("radio").nth(2).getAttribute("data-choice");
  await a.ctx.setOffline(true);
  await answer(tab1, 2);
  await tab1.waitForTimeout(2500);
  const stillThere = (await tab1.locator("h1").count()) === 1 && (await tab1.locator("h1").textContent()) === stemBefore;
  ok("réseau coupé : la question reste affichée, la page ne plante pas", stillThere, stillThere ? "" : plain(await tab1.textContent("body")).slice(0, 120));
  ok("réseau coupé : un message d'erreur invite à réessayer", (await alerts(tab1).count()) === 1, `alertes=${await alerts(tab1).count()}`);
  ok("réseau coupé : aucune réponse enregistrée", (await storedChoice(attemptId, 2)) === null);
  await a.ctx.setOffline(false);
  problems.length = 0; // les erreurs réseau de la coupure sont attendues
  if (!stillThere) await tab1.goto(attemptUrl);
  const retry = tab1.getByRole("button", { name: "Vérifier ma réponse" });
  if (!(await retry.isEnabled().catch(() => false))) await tab1.getByRole("radio").nth(2).click();
  await retry.click();
  const recovered = await explained(tab1).then(() => true, () => false);
  ok("réseau revenu : la même réponse passe au second essai", recovered && (await storedChoice(attemptId, 2)) === offlineChoice);

  // ==== 3. Accès qui expire au milieu de la séance =============================================
  await tab2.reload();
  ok("avant la fin d'accès : question 3 servie", (await tab2.textContent("main")).includes("Question 3"));
  await sql`update entitlements set ends_at = now() - interval '1 second' where user_id = ${a.id}`;
  await answer(tab2, 0);
  await tab2.waitForURL("**/fr/pricing?e=quota", { timeout: 8000 });
  ok("fin d'accès en séance : la réponse est refusée et la page des tarifs explique pourquoi", (await alerts(tab2).count()) === 1);
  ok("fin d'accès en séance : la réponse refusée n'est pas enregistrée", (await storedChoice(attemptId, 3)) === null);
  await tab2.goto(BASE + "/fr/exam");
  ok("fin d'accès en séance : examen blanc verrouillé", (await tab2.textContent("main")).includes("accès complet"));
  await sql`update entitlements set ends_at = now() + interval '30 days' where user_id = ${a.id}`;
  await tab2.goto(attemptUrl);
  await answer(tab2, 0);
  ok("accès rétabli : la séance reprend à la question 3", await explained(tab2).then(() => true, () => false) && (await storedChoice(attemptId, 3)) !== null);

  // ==== 4. Paiement réussi, webhook en retard ==================================================
  const w = await makeUser("webhook");
  const orderId = publicId();
  const [order] = await sql`insert into orders (public_id, user_id, tier, kind, stripe_session_id) values (${orderId}, ${w.id}, 'divemaster', 'purchase', ${"cs_test_edge_" + orderId}) returning id`;
  await w.page.goto(`${BASE}/fr/checkout/return?order=${orderId}`);
  ok("webhook en retard : page d'attente, avec un bouton pour vérifier à nouveau", (await w.page.textContent("main")).includes("en cours d'activation") && (await w.page.getByRole("link", { name: "Vérifier à nouveau" }).count()) === 1);
  await w.page.goto(BASE + "/fr/exam");
  ok("webhook en retard : aucun accès tant qu'il n'est pas arrivé", (await w.page.textContent("main")).includes("accès complet"));
  // Effet du webhook (testé pour lui-même dans smoke-edges.ts) : commande payée, droit ouvert.
  await sql`insert into entitlements (user_id, tier, source, starts_at, ends_at, order_id) values (${w.id}, 'divemaster', 'purchase', now(), now() + interval '30 days', ${order.id})`;
  await sql`update orders set status = 'paid', paid_at = now(), amount_cents = 1900, currency = 'eur' where id = ${order.id}`;
  await w.page.goto(`${BASE}/fr/checkout/return?order=${orderId}`);
  ok("webhook arrivé : la page de retour annonce l'accès", (await w.page.textContent("main")).includes("Ton accès est actif"));
  await w.page.goto(BASE + "/fr/exam");
  ok("webhook arrivé : examen blanc ouvert", (await w.page.getByRole("button", { name: "Commencer l'examen" }).count()) === 1);

  // ==== 5. Prix selon la langue, puis double clic sur « payer » ================================
  const d = await makeUser("suppr");
  await d.page.goto(BASE + "/en/pricing");
  const en = plain(await d.page.textContent("main"));
  await d.page.goto(BASE + "/fr/pricing");
  const fr = plain(await d.page.textContent("main"));
  ok("prix selon la langue : « 19 € » en français, « €19 » en anglais", fr.includes("19 €") && fr.includes("29 €") && en.includes("€19") && en.includes("€29"));
  await d.page.getByRole("checkbox").first().check();
  await d.page.getByRole("button", { name: "Obtenir l'accès" }).first().dblclick();
  await d.page.waitForURL("**/fr/checkout/return**");
  await d.page.waitForTimeout(1500);
  const [{ n: orders }] = await sql`select count(*)::int as n from orders where user_id = ${d.id}`;
  const [{ n: rights }] = await sql`select count(*)::int as n from entitlements where user_id = ${d.id}`;
  ok("double clic sur « payer » : une seule commande, un seul droit", orders === 1 && rights === 1, `commandes=${orders} droits=${rights}`);
  const openMails = await countMails(d.email, "Ton accès Divemaster est ouvert", 300);
  ok("achat : un e-mail annonce l'accès ouvert et souhaite bonne chance", openMails === 1, `e-mails=${openMails}`);

  // ==== 6. Suppression d'un compte avec un accès payant en cours ===============================
  await d.page.goto(BASE + "/fr/account");
  await d.page.locator("#confirm").fill("delete");
  await d.page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await alerts(d.page).waitFor();
  ok("suppression : refusée sans la confirmation exacte", (await sql`select 1 from users where id = ${d.id} and email = ${d.email}`).length === 1);
  await d.page.locator("#confirm").fill("DELETE");
  await d.page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await d.page.waitForURL(BASE + "/fr");
  const [gone] = await sql`select email, email_canonical, blocked, level_id, first_name from users where id = ${d.id}`;
  ok("suppression : adresse effacée, compte bloqué", gone.email.startsWith("deleted-") && gone.email.endsWith("@invalid") && gone.blocked && gone.level_id === null && !gone.email_canonical.includes("flow.test"));
  const [{ n: rightsLeft }] = await sql`select count(*)::int as n from entitlements where user_id = ${d.id}`;
  const [{ n: sessionsLeft }] = await sql`select count(*)::int as n from sessions where user_id = ${d.id}`;
  const [{ n: ordersLeft }] = await sql`select count(*)::int as n from orders where user_id = ${d.id}`;
  ok("suppression : accès payant et session retirés", rightsLeft === 0 && sessionsLeft === 0);
  ok("suppression : la commande est conservée pour la comptabilité, sans adresse", ordersLeft === 1);
  await d.page.goto(BASE + "/fr/dashboard");
  ok("suppression : l'ancienne session ne donne plus accès", d.page.url().includes("/fr/login"), d.page.url());
  ok("suppression : export des données refusé", (await d.page.request.get(BASE + "/api/account/export")).status() === 401);
  // La même adresse se réinscrit : compte neuf, sans l'accès payé par l'ancien.
  await d.page.goto(BASE + "/fr/login");
  await d.page.getByLabel("Adresse e-mail").fill(d.email);
  await d.page.getByRole("button", { name: "Recevoir mon lien" }).click();
  await d.page.waitForURL("**/fr/login/sent");
  const again = await waitLoginMail(d.email, 1);
  ok("suppression : la même adresse peut se réinscrire", !!again);
  if (again) {
    await d.page.goto(again);
    await d.page.getByRole("button", { name: "Me connecter" }).click();
    await d.page.waitForURL("**/fr/welcome");
    const [fresh] = await sql`select id from users where email = ${d.email}`;
    userIds.push(fresh.id);
    await d.page.goto(BASE + "/fr/account");
    ok("suppression : le nouveau compte est gratuit, l'ancien accès n'est pas repris", fresh.id !== d.id && (await d.page.textContent("main")).includes("Compte gratuit"));
    const welcomes = await countMails(d.email, "Bienvenue sur Okay Turtle");
    ok("première connexion : un e-mail de bienvenue, en plus du lien de connexion", welcomes === 1, `e-mails=${welcomes}`);
  }

  // ==== 7. Deux demandes de lien de connexion rapprochées ======================================
  // Règle du code (src/lib/dal/auth.ts) : chaque lien reste valable jusqu'à son expiration, pour qu'un tiers ne puisse
  // pas annuler le lien que le candidat vient de recevoir. Dès qu'un lien sert, les autres sont annulés.
  const twice = mail("liens");
  const ctxA = await browser.newContext({ locale: "fr-FR" });
  const pa = watch(await ctxA.newPage());
  for (let i = 0; i < 2; i++) {
    await pa.goto(BASE + "/fr/login");
    await pa.getByLabel("Adresse e-mail").fill(twice);
    await pa.getByRole("button", { name: "Recevoir mon lien" }).click();
    await pa.waitForURL("**/fr/login/sent");
  }
  const [link1, link2] = [await waitLoginMail(twice, 1), await waitLoginMail(twice, 2)];
  const [linksUser] = await sql`select id from users where email = ${twice}`;
  if (linksUser) userIds.push(linksUser.id);
  const [{ n: valid }] = await sql`select count(*)::int as n from magic_tokens where user_id = ${linksUser?.id ?? -1} and used_at is null and expires_at > now()`;
  ok("deux demandes de lien : deux e-mails, deux liens différents, tous deux valables", !!link1 && !!link2 && link1 !== link2 && valid === 2, `valables=${valid}`);
  if (link1 && link2) {
    // Le premier lien reçu est utilisé alors qu'un second a été demandé entre-temps.
    await pa.goto(link1);
    await pa.getByRole("button", { name: "Me connecter" }).click();
    await pa.waitForURL(/\/fr\/(welcome|dashboard)/);
    ok("deux demandes de lien : le premier lien fonctionne encore", true);
    const ctxB = await browser.newContext({ locale: "fr-FR" });
    const pb = watch(await ctxB.newPage());
    await pb.goto(link2);
    await pb.getByRole("button", { name: "Me connecter" }).click();
    await pb.waitForURL("**/fr/login?e=invalid");
    ok("deux demandes de lien : une fois connecté, l'autre lien est refusé", true);
    // Compte neuf sans niveau : le tableau de bord renvoie au choix de la fédération, pas à la connexion.
    await pa.goto(BASE + "/fr/dashboard");
    ok("deux demandes de lien : la session ouverte par le premier lien reste active", !pa.url().includes("/login"), pa.url());
    // Nouvelle connexion du même compte : pas de second e-mail de bienvenue.
    await pb.goto(BASE + "/fr/login");
    await pb.getByLabel("Adresse e-mail").fill(twice);
    await pb.getByRole("button", { name: "Recevoir mon lien" }).click();
    await pb.waitForURL("**/fr/login/sent");
    const link3 = await waitLoginMail(twice, 3);
    if (link3) {
      await pb.goto(link3);
      await pb.getByRole("button", { name: "Me connecter" }).click();
      await pb.waitForURL(/\/fr\/(welcome|dashboard|start)/);
    }
    const twiceWelcomes = await countMails(twice, "Bienvenue sur Okay Turtle");
    ok("bienvenue : envoyé une seule fois, pas aux connexions suivantes", !!link3 && twiceWelcomes === 1, `e-mails=${twiceWelcomes}`);
  }

  ok("aucune erreur dans la console du navigateur (hors coupure réseau)", problems.length === 0, problems.slice(0, 3).join(" | "));
} catch (e) {
  ok("parcours sans erreur inattendue", false, String(e).split("\n")[0]);
} finally {
  await browser?.close();
  const ids = userIds.concat([-1]);
  await sql`delete from entitlements where user_id in ${sql(ids)}`;
  await sql`delete from orders where user_id in ${sql(ids)}`;
  await sql`delete from audit_log where actor_user_id in ${sql(ids)}`;
  await sql`delete from rate_limits where key in ${sql(ids.flatMap((id) => [`attempt:create:${id}`, `answer:${id}`, `checkout:${id}`]))}`;
  await sql`delete from users where id in ${sql(ids)}`.catch((e) => console.log(`Ménage incomplet : ${String(e).split("\n")[0]}`));
  await sql.end();
}
console.log(failures === 0 ? "\nCas limites dans le navigateur : tout passe." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
