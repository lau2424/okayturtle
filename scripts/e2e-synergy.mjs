// Parcours croisés dans un vrai navigateur : guide, inscription, quota, centre, invitations, achat, retour de paiement,
// remboursement, fin d'accès. Les liens viennent des vrais e-mails, lus dans le journal du serveur de développement
// (sans clé Resend, chaque e-mail y est écrit) : aucun jeton n'est fabriqué en base, sauf la session de l'admin.
// Usage : node --env-file=.env.local scripts/e2e-synergy.mjs [journal du serveur] [dossier des captures]
// Journal par défaut : .next/dev/logs/next-development.log (écrit par « npm run dev »).
import { chromium } from "playwright";
import postgres from "postgres";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const LOG = process.argv[2] || ".next/dev/logs/next-development.log";
const SHOTS = process.argv[3];
if (!existsSync(LOG)) {
  console.error(`Journal du serveur introuvable : ${LOG}. Lance « npm run dev » ou donne le chemin du journal.`);
  process.exit(2);
}
const sql = postgres(process.env.DATABASE_URL, { max: 2 });
const adminEmail = (process.env.ADMIN_EMAILS || "").split(",")[0].trim().toLowerCase();
const problems = [];
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, caret: "initial" });
};
const hash = (t) => createHash("sha256").update(t).digest("hex");
const watch = (page) => {
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
};

// --- E-mails du journal -------------------------------------------------------------------------
// Seuls les e-mails écrits après le lancement du script comptent (position en octets : le journal contient des accents).
const logStart = statSync(LOG).size;
function mails() {
  const text = readFileSync(LOG).subarray(logStart).toString("utf8");
  const found = [];
  for (const line of text.split("\n")) {
    let message;
    try { message = JSON.parse(line).message; } catch { message = line; }
    if (typeof message !== "string" || !message.includes("[dev e-mail] à ")) continue;
    const [, head, ...rest] = message.split("\n");
    const to = head.replace("[dev e-mail] à ", "").split(",").map((s) => s.trim().toLowerCase());
    const subject = rest[0] ?? "";
    const body = rest.slice(1).join("\n");
    const urls = [...body.matchAll(/https?:\/\/\S+/g)].map((m) => m[0]);
    found.push({ to, subject, body, url: urls.at(-1) ?? null });
  }
  return found;
}
/** Attend le n-ième e-mail (à partir de 1) envoyé à cette adresse et dont l'objet contient le texte donné. */
async function mailTo(address, subjectPart, nth = 1) {
  for (let i = 0; i < 60; i++) {
    const list = mails().filter((m) => m.to.includes(address.toLowerCase()) && m.subject.includes(subjectPart));
    if (list.length >= nth) return list[nth - 1];
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}
const countMails = (address, subjectPart) => mails().filter((m) => m.to.includes(address.toLowerCase()) && m.subject.includes(subjectPart)).length;

/** Connexion par le lien magique reçu par e-mail. La page de vérification demande une confirmation. */
async function loginFromMail(page, address, nth = 1) {
  const mail = await mailTo(address, "lien de connexion", nth);
  if (!mail?.url) throw new Error(`Pas d'e-mail de connexion pour ${address}`);
  await page.goto(mail.url);
  await page.getByRole("button", { name: "Me connecter" }).click();
  return mail;
}

const stamp = Date.now();
const managerEmail = `e2e-syn-gerant-${stamp}@flow.test`;
const s1 = `e2e-syn-nouveau-${stamp}@flow.test`; // nouvelle adresse, invitée par le centre
const s2 = `e2e-syn-gratuit-${stamp}@flow.test`; // compte gratuit au quota épuisé, invité ensuite
const s3 = `e2e-syn-annule-${stamp}@flow.test`; // invitation annulée par le remboursement
const centerName = `Centre Synergie ${stamp % 100000}`;
const createdSessions = [];

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const mobile = { viewport: { width: 390, height: 844 }, locale: "fr-FR" };

  // ==== 1. Guide : public, relié à la page d'accueil et à l'inscription ===========================
  const vctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  const vp = await vctx.newPage();
  watch(vp);
  await vp.goto(BASE + "/fr");
  ok("accueil : partie guide gratuit", (await vp.getByRole("heading", { name: "Le guide gratuit de la théorie de plongée pro" }).count()) === 1);
  ok("accueil : trois articles mis en avant", (await vp.locator('main a[href^="/fr/guide/"]').count()) === 3);
  ok("menu visiteur : lien Guide", (await vp.locator("header").getByRole("link", { name: "Guide", exact: true }).count()) === 1);
  await vp.getByRole("link", { name: "Voir tous les articles" }).click();
  await vp.waitForURL("**/fr/guide");
  ok("guide : quatorze articles listés", (await vp.locator('main a[href^="/fr/guide/"]').count()) === 14);
  await shot(vp, "s01-guide");
  await vp.locator('main a[href="/fr/guide/federations-compared"]').click();
  await vp.waitForURL("**/fr/guide/federations-compared");
  const article = await vp.textContent("main");
  ok("article : lisible sans compte, avec ses sous-titres", article.includes("Les organismes internationaux, un par un") && article.includes("Le cas français en détail"));
  ok("article : photo créditée avec sa licence", (await vp.locator('figcaption a[href^="https://commons.wikimedia.org/"]').count()) === 1 && (await vp.locator('figcaption a[href^="https://creativecommons.org/"]').count()) === 1);
  ok("article : trois articles à lire ensuite", (await vp.locator('main section a[href^="/fr/guide/"]').count()) === 3);
  ok("article : titre de l'onglet", (await vp.title()).startsWith("PADI, SSI"));
  ok("article : pas de débordement horizontal sur mobile", await (async () => {
    await vp.setViewportSize({ width: 390, height: 844 });
    const r = await vp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await vp.setViewportSize({ width: 1280, height: 900 });
    return r;
  })());
  await vp.goto(BASE + "/en/guide/nitrox-explained");
  ok("guide anglais", (await vp.getByRole("heading", { level: 1 }).textContent()).startsWith("Nitrox explained"));
  await vp.goto(BASE + "/es/guide/nitrox-explained");
  ok("langue sans traduction : guide en anglais, marqué comme tel", (await vp.locator("article[lang=en]").count()) === 1);
  const before404 = problems.length;
  ok("article inconnu : 404", (await vp.goto(BASE + "/fr/guide/inconnu"))?.status() === 404);
  problems.splice(before404);
  const sitemap = await (await vp.request.get(BASE + "/sitemap.xml")).text();
  ok("sitemap : guide et articles, en français et en anglais", sitemap.includes("/fr/guide</loc>") && sitemap.includes("/en/guide/exam-day</loc>"));
  await vctx.close();

  // ==== 2. Du guide à l'inscription, jusqu'au quota épuisé ======================================
  const s2ctx = await browser.newContext(mobile);
  const s2p = await s2ctx.newPage();
  watch(s2p);
  await s2p.goto(BASE + "/fr/guide/study-method");
  await s2p.getByRole("link", { name: "Commencer gratuitement" }).last().click();
  await s2p.waitForURL("**/fr/start");
  ok("guide : l'encadré de fin d'article mène au choix de la fédération", true);
  await s2p.getByRole("link", { name: /FFESSM/ }).click();
  await s2p.waitForURL("**/fr/start/*");
  await s2p.getByRole("button", { name: "Choisir" }).first().click();
  await s2p.waitForURL("**/fr/login");
  await s2p.getByLabel("Adresse e-mail").fill(s2);
  await s2p.getByRole("button", { name: "Recevoir mon lien" }).click();
  await s2p.waitForURL("**/fr/login/sent");
  const s2mail = await loginFromMail(s2p, s2);
  ok("inscription : e-mail de connexion reçu, en français", s2mail.subject === "Ton lien de connexion Okay Turtle");
  await s2p.waitForURL("**/fr/welcome");
  await s2p.getByRole("button", { name: "Continuer" }).click();
  await s2p.waitForURL("**/fr/dashboard");
  ok("inscription : niveau choisi avant la connexion appliqué", (await s2p.textContent("main")).includes("FFESSM"));
  ok("lien magique à usage unique", await (async () => {
    const other = await browser.newContext(mobile);
    const op = await other.newPage();
    await op.goto(s2mail.url);
    const btn = op.getByRole("button", { name: "Me connecter" });
    if (await btn.count()) await btn.click();
    await op.waitForLoadState("networkidle");
    const text = await op.textContent("main");
    await other.close();
    return text.includes("invalide ou a expiré");
  })());

  await s2p.goto(BASE + "/fr/practice");
  await s2p.getByRole("button", { name: /Commencer/ }).click();
  await s2p.waitForURL("**/fr/attempt/*");
  for (let i = 0; i < 20; i++) {
    await s2p.getByRole("radio").nth(i % 4).click();
    await s2p.getByRole("button", { name: "Vérifier ma réponse" }).click();
    await s2p.getByText("Explication", { exact: true }).first().waitFor();
    const next = s2p.getByRole("button", { name: "Question suivante" });
    if (await next.count()) { await next.click(); await s2p.waitForURL(`**n=${i + 2}`); }
  }
  await s2p.goto(BASE + "/fr/practice");
  await s2p.getByRole("button", { name: /Commencer/ }).click();
  await s2p.waitForURL("**/fr/practice?e=quota");
  ok("compte gratuit : quota épuisé après 20 réponses", true);
  await s2p.goto(BASE + "/fr/exam");
  ok("compte gratuit : examen blanc verrouillé", (await s2p.textContent("main")).includes("accès complet"));

  // ==== 3. Centre : inscription du gérant par e-mail, validation par l'admin, achat ===============
  const mctx = await browser.newContext(mobile);
  const mp = await mctx.newPage();
  watch(mp);
  await mp.goto(BASE + "/fr/center");
  await mp.getByRole("button", { name: "Continuer" }).click();
  await mp.waitForURL("**/fr/login");
  await mp.getByLabel("Adresse e-mail").fill(managerEmail);
  await mp.getByRole("button", { name: "Recevoir mon lien" }).click();
  await mp.waitForURL("**/fr/login/sent");
  await loginFromMail(mp, managerEmail);
  await mp.waitForURL("**/fr/center");
  ok("gérant : après le lien de l'e-mail, retour direct sur l'espace centre", (await mp.getByLabel("Nom du centre").count()) === 1);
  await mp.getByLabel("Nom du centre").fill(centerName);
  await mp.getByLabel("Pays").selectOption("FR");
  await mp.getByLabel(/J'accepte les conditions/).check();
  await mp.getByRole("button", { name: "Envoyer ma demande" }).click();
  await mp.getByRole("heading", { name: /en cours de vérification/ }).waitFor();
  const alert = await mailTo(adminEmail, "nouvelle demande d'espace centre");
  ok("admin : alerté par e-mail de la demande, avec le lien de l'admin", !!alert && alert.body.includes(centerName) && !!alert.url?.includes("/admin/centers"), alert?.subject);

  const [admin] = await sql`select id from users where email = ${adminEmail} and role = 'admin'`;
  if (!admin) throw new Error(`Compte admin absent de la base de développement : ${adminEmail}`);
  const adminToken = randomBytes(32).toString("base64url");
  createdSessions.push(hash(adminToken));
  await sql`insert into sessions (user_id, token_hash, expires_at) values (${admin.id}, ${hash(adminToken)}, now() + interval '1 hour')`;
  const actx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  await actx.addCookies([{ name: "ot_session", value: adminToken, url: BASE, httpOnly: true, sameSite: "Lax" }]);
  const ap = await actx.newPage();
  await ap.goto(alert?.url ?? BASE + "/admin/centers");
  await ap.getByRole("row", { name: new RegExp(centerName) }).getByRole("button", { name: "Valider" }).click();
  await ap.waitForURL("**/admin/centers?status=pending");
  const approved = await mailTo(managerEmail, "Ton espace centre est validé");
  ok("gérant : e-mail de validation reçu", !!approved && approved.body.includes(centerName));
  await mp.goto(approved?.url ?? BASE + "/fr/center");
  ok("gérant : le lien de l'e-mail ouvre le tableau de bord du centre", (await mp.getByRole("heading", { name: centerName }).count()) === 1);

  await mp.getByRole("link", { name: "Acheter des accès" }).click();
  await mp.getByRole("button", { name: "Acheter : Divemaster, Lot de 10", exact: true }).click();
  await mp.waitForURL("**/fr/center/purchase?order=*");
  ok("gérant : retour de paiement, stock crédité", (await mp.locator("main [role=status]").textContent()).includes("10 accès Divemaster"));

  // ==== 4. Invitations envoyées par e-mail ======================================================
  await mp.goto(BASE + "/fr/center/invite");
  await mp.getByLabel("Adresses e-mail, une par ligne").fill(`${s1}\n${s2}\n${s3}`);
  await mp.getByRole("button", { name: "Envoyer les invitations" }).click();
  await mp.locator("main [role=status]").waitFor();
  const inv1 = await mailTo(s1, centerName);
  const inv2 = await mailTo(s2, centerName);
  const inv3 = await mailTo(s3, centerName);
  ok("invitations : un e-mail par élève, au nom du centre, avec son lien", [inv1, inv2, inv3].every((m) => m?.subject.includes("t'offre 30 jours") && m.url?.includes("/fr/invite?token=")));
  ok("invitations : chaque lien est différent", new Set([inv1?.url, inv2?.url, inv3?.url]).size === 3);

  // Nouvelle adresse : le lien de l'e-mail crée le compte.
  const s1ctx = await browser.newContext(mobile);
  const s1p = await s1ctx.newPage();
  watch(s1p);
  await s1p.goto(inv1.url);
  await s1p.getByRole("button", { name: "Activer mon accès" }).click();
  await s1p.waitForURL(/\/fr\/(welcome|dashboard|start)/);
  // L'invitation ne fixe pas de niveau : le nouvel élève choisit sa fédération, comme tout nouveau compte.
  await s1p.goto(BASE + "/fr/dashboard");
  ok("nouvel élève : choix de la fédération demandé", s1p.url().includes("/fr/start"), s1p.url());
  await s1p.getByRole("link", { name: /FFESSM/ }).click();
  await s1p.waitForURL("**/fr/start/*");
  await s1p.getByRole("button", { name: "Choisir" }).first().click();
  await s1p.waitForURL(/\/fr\/(welcome|dashboard)/);
  if (s1p.url().includes("/welcome")) { await s1p.getByRole("button", { name: "Continuer" }).click(); await s1p.waitForURL("**/fr/dashboard"); }
  await s1p.goto(BASE + "/fr/exam");
  ok("nouvel élève : examen blanc ouvert grâce au centre", (await s1p.getByRole("button", { name: "Commencer l'examen" }).count()) === 1, `${s1p.url()} ${(await s1p.textContent("main")).slice(0, 200)}`);

  // Compte gratuit au quota épuisé, sur un autre appareil : invitation, lien de connexion par e-mail, retour sur l'invitation.
  const s2b = await browser.newContext(mobile);
  const s2bp = await s2b.newPage();
  watch(s2bp);
  await s2bp.goto(inv2.url);
  ok("compte existant : connexion demandée avant d'ajouter l'accès", (await s2bp.textContent("main")).includes("Cette adresse a déjà un compte"));
  await s2bp.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await s2bp.waitForURL("**/fr/login/sent");
  await loginFromMail(s2bp, s2, 2);
  await s2bp.waitForURL("**/fr/invite?id=*");
  ok("compte existant : après le lien de connexion, retour sur l'invitation", (await s2bp.getByRole("button", { name: "Ajouter à mon compte" }).count()) === 1);
  await s2bp.getByRole("button", { name: "Ajouter à mon compte" }).click();
  await s2bp.waitForURL("**/fr/dashboard");
  await s2bp.goto(BASE + "/fr/practice");
  await s2bp.getByRole("button", { name: /Commencer/ }).click();
  await s2bp.waitForURL("**/fr/attempt/*");
  ok("ancien compte gratuit : l'accès offert lève le quota", true);
  await s2bp.goto(BASE + "/fr/exam");
  ok("ancien compte gratuit : examen blanc ouvert", (await s2bp.getByRole("button", { name: "Commencer l'examen" }).count()) === 1);
  // Session unique : la connexion sur le second appareil a fermé la première.
  await s2p.goto(BASE + "/fr/dashboard");
  ok("session unique : le premier appareil est déconnecté", s2p.url().includes("/fr/login"), s2p.url());

  await mp.goto(BASE + "/fr/center");
  // Stock, en attente, disponible (sans la date d'expiration écrite sous le stock).
  const cells = (await mp.getByRole("row", { name: /^Divemaster/ }).first().locator("td").evaluateAll(
    (tds) => tds.slice(1).map((td) => td.firstChild?.textContent?.trim() ?? ""))).join("|");
  ok("centre : deux activations, une invitation en attente", cells === "8|1|7", cells);

  // ==== 5. Prolongation par le centre, e-mail à l'élève =========================================
  await mp.goto(BASE + "/fr/center/students");
  await mp.getByRole("button", { name: `Prolonger de 30 jours : ${s1}` }).click();
  await mp.waitForURL("**/center/students?m=extended*");
  const extended = await mailTo(s1, "a prolongé ton accès");
  ok("prolongation : e-mail à l'élève avec la nouvelle date", !!extended && /jusqu'au \d+ \S+ \d{4}/.test(extended.body));
  await s1p.goto(extended?.url ?? BASE + "/fr/dashboard");
  ok("prolongation : le lien de l'e-mail ouvre le tableau de bord", s1p.url().endsWith("/fr/dashboard"), s1p.url());

  // ==== 6. L'élève offert achète lui-même le palier moniteur ====================================
  await s1p.goto(BASE + "/fr/pricing");
  const instructorCard = s1p.locator("article").filter({ has: s1p.getByRole("heading", { name: "Moniteur" }) });
  await instructorCard.getByRole("checkbox").check();
  await instructorCard.getByRole("button", { name: "Obtenir l'accès" }).click();
  await s1p.waitForURL("**/fr/checkout/return?order=*");
  ok("achat après un accès offert : paiement confirmé", (await s1p.textContent("main")).includes("Ton accès est actif"));
  const returnUrl = s1p.url();
  const [ents] = await sql`select string_agg(e.tier || ':' || e.source, ',' order by e.id) as list from entitlements e join users u on u.id = e.user_id where u.email = ${s1}`;
  ok("droits de l'élève : deux accès offerts et un achat moniteur", ents.list === "divemaster:center,divemaster:center,instructor:purchase", ents.list);
  await s1p.goto(BASE + "/fr/account");
  const acc = await s1p.textContent("main");
  ok("compte : accès moniteur en cours, et le centre toujours listé", acc.includes("Moniteur") && acc.includes(centerName));
  await s1p.goto(BASE + "/fr/pricing");
  ok("tarifs : palier Divemaster indiqué comme couvert par le moniteur", (await s1p.textContent("main")).includes((await s1p.locator(".notice").first().textContent()) ?? "§") && (await s1p.getByRole("button", { name: "Obtenir l'accès" }).count()) === 0);
  await mp.goto(BASE + "/fr/center/students");
  ok("centre : l'élève qui a acheté reste dans la liste", (await mp.getByRole("listitem").filter({ hasText: s1 }).count()) === 1);

  // Page de retour : jamais un moyen d'obtenir un accès.
  const b404 = problems.length;
  ok("retour de paiement : commande d'un autre compte introuvable", (await s2bp.goto(returnUrl))?.status() === 404);
  ok("retour de paiement : commande inventée introuvable", (await s2bp.goto(BASE + "/fr/checkout/return?order=AAAAAAAAAAAAAAAAAAAAAA"))?.status() === 404);
  problems.splice(b404);
  const anon = await browser.newContext(mobile);
  const anp = await anon.newPage();
  await anp.goto(returnUrl);
  ok("retour de paiement : visiteur renvoyé vers la connexion", anp.url().includes("/fr/login"), anp.url());
  await anon.close();

  // ==== 7. Remboursement du lot : l'invitation en attente est annulée, l'e-mail part au gérant ======
  await mp.goto(BASE + "/fr/center");
  await mp.getByRole("link", { name: /Rembourser les accès inutilisés du lot/ }).click();
  await mp.waitForURL("**/center/refund?order=*");
  await mp.getByRole("button", { name: "Confirmer le remboursement" }).click();
  await mp.waitForURL("**/center?m=refund-ok*");
  const cancelled = await mailTo(managerEmail, "Invitations annulées");
  ok("remboursement : e-mail au gérant listant l'invitation annulée", !!cancelled && cancelled.body.includes(s3) && !cancelled.body.includes(s1));
  const s3ctx = await browser.newContext(mobile);
  const s3p = await s3ctx.newPage();
  await s3p.goto(inv3.url);
  ok("invitation annulée : le lien de l'e-mail n'ouvre plus d'accès", (await s3p.textContent("main")).includes("Ce lien n'est plus valable") && (await s3p.getByRole("button", { name: "Activer mon accès" }).count()) === 0);
  await s3ctx.close();
  await s1p.goto(BASE + "/fr/exam");
  ok("remboursement : les accès déjà activés restent ouverts", (await s1p.getByRole("button", { name: "Commencer l'examen" }).count()) === 1);
  ok("remboursement : aucun e-mail aux élèves", countMails(s1, "rembours") + countMails(s2, "rembours") === 0);

  // ==== 8. Fin de l'accès offert : retour au compte gratuit =====================================
  await sql`update entitlements set starts_at = now() - interval '31 days', ends_at = now() - interval '1 minute'
    where user_id = (select id from users where email = ${s2}) and source = 'center'`;
  await s2bp.goto(BASE + "/fr/exam");
  ok("accès offert terminé : examen blanc de nouveau verrouillé", (await s2bp.textContent("main")).includes("accès complet"));
  await s2bp.goto(BASE + "/fr/practice");
  await s2bp.getByRole("button", { name: /Commencer/ }).click();
  await s2bp.waitForURL("**/fr/practice?e=quota");
  ok("accès offert terminé : le quota gratuit épuisé s'applique de nouveau", true);
  await mp.goto(BASE + "/fr/center/students");
  ok("centre : fin de l'accès offert affichée", (await mp.getByRole("listitem").filter({ hasText: s2 }).textContent()).includes("Accès offert terminé"));

  // ==== 9. Menu d'un compte connecté : le guide reste accessible =================================
  await s1p.setViewportSize({ width: 1280, height: 900 });
  await s1p.goto(BASE + "/fr/dashboard");
  ok("menu connecté (bureau) : lien Guide", (await s1p.locator("header").getByRole("link", { name: "Guide", exact: true }).count()) === 1);
  await shot(s1p, "s02-tableau-de-bord");

  ok("aucune erreur dans la console du navigateur", problems.length === 0, problems.slice(0, 3).join(" | "));
} catch (e) {
  ok("parcours sans erreur inattendue", false, String(e).split("\n")[0]);
} finally {
  await browser?.close();
  // Ménage : comptes, centre et commandes créés par ce script.
  const users = await sql`select id from users where email in ${sql([managerEmail, s1, s2, s3])}`;
  const ids = users.map((u) => u.id).concat([-1]);
  const centers = await sql`select id, public_id from dive_centers where manager_user_id in ${sql(ids)}`;
  const cids = centers.map((c) => c.id).concat([-1]);
  for (const c of centers) await sql`delete from audit_log where target = ${"center:" + c.public_id}`;
  await sql`delete from sessions where token_hash in ${sql(createdSessions.length ? createdSessions : ["-"])}`;
  await sql`delete from center_students where center_id in ${sql(cids)} or user_id in ${sql(ids)}`;
  await sql`delete from center_unit_movements where center_id in ${sql(cids)}`;
  await sql`delete from entitlements where user_id in ${sql(ids)}`;
  await sql`delete from center_invitations where center_id in ${sql(cids)}`;
  await sql`delete from center_orders where center_id in ${sql(cids)}`;
  await sql`delete from dive_centers where id in ${sql(cids)}`;
  await sql`delete from orders where user_id in ${sql(ids)}`;
  await sql`delete from audit_log where actor_user_id in ${sql(ids)}`;
  await sql`delete from users where id in ${sql(ids)}`.catch((e) => console.log(`Ménage incomplet : ${String(e).split("\n")[0]}`));
  await sql.end();
}
console.log(failures === 0 ? "\nParcours croisés : tout passe." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
