// Parcours de l'espace centre dans un vrai navigateur, sur le serveur de développement.
// Les sessions sont ouvertes directement en base (comme après un lien magique) : pas besoin du journal du serveur.
// Usage : node --env-file=.env.local scripts/e2e-centers.mjs [dossier des captures]
import { chromium } from "playwright";
import postgres from "postgres";
import { createHash, randomBytes } from "node:crypto";

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const SHOTS = process.argv[2];
const sql = postgres(process.env.DATABASE_URL, { max: 2 });
const adminEmail = (process.env.ADMIN_EMAILS || "").split(",")[0].trim().toLowerCase();
const problems = [];
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
// Le lien « Centre » de l'en-tête n'existe qu'à partir de la largeur tablette.
const centerLinkCount = async (page) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const n = await page.getByRole("link", { name: "Centre", exact: true }).count();
  await page.setViewportSize({ width: 390, height: 844 });
  return n;
};
// Stock, en attente, disponible de la ligne Divemaster du tableau de bord (sans la date d'expiration sous le stock).
const stockCells = async (page) => (await page.getByRole("row", { name: /^Divemaster/ }).first().locator("td").evaluateAll(
  (tds) => tds.slice(1).map((td) => td.firstChild?.textContent?.trim() ?? ""))).join("|");
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, caret: "initial" });
};
const hash = (t) => createHash("sha256").update(t).digest("hex");
const pid = () => randomBytes(16).toString("base64url");

// Sessions ouvertes par ce script, seules supprimées à la fin : la session admin du développeur reste ouverte.
const createdSessions = [];
async function sessionFor(userId) {
  const token = randomBytes(32).toString("base64url");
  createdSessions.push(hash(token));
  await sql`insert into sessions (user_id, token_hash, expires_at) values (${userId}, ${hash(token)}, now() + interval '1 hour')`;
  return token;
}
const cookie = (value) => ({ name: "ot_session", value, url: BASE, httpOnly: true, sameSite: "Lax" });

const email = `e2e-centre-${Date.now()}@flow.test`;
const [manager] = await sql`insert into users (public_id, email, email_canonical, verified_at, locale, profile_asked_at)
  values (${pid()}, ${email}, ${email}, now(), 'fr', now()) returning id`;
const [admin] = await sql`select id from users where email = ${adminEmail} and role = 'admin'`;
const stamp = Date.now();
const studentNew = `e2e-centre-eleve-${stamp}@flow.test`;
const studentOld = `e2e-centre-ancien-${stamp}@flow.test`;
const studentGone = `e2e-centre-annule-${stamp}@flow.test`;
const [oldUser] = await sql`insert into users (public_id, email, email_canonical, verified_at, locale, profile_asked_at, level_id)
  values (${pid()}, ${studentOld}, ${studentOld}, now(), 'fr', now(), (select id from levels where tier = 'instructor' and active order by id limit 1)) returning id`;

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));

  // Visiteur : présentation, puis connexion, avec la destination retenue.
  await page.goto(BASE + "/fr/center");
  ok("visiteur : présentation de l'offre centres", (await page.textContent("main")).includes("Tu gères un centre de plongée"));
  await shot(page, "c01-visiteur");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.waitForURL("**/fr/login");
  ok("visiteur : destination retenue pour après la connexion", (await ctx.cookies()).some((c) => c.name === "ot_next" && c.value === "center"));

  // Gérant connecté : formulaire, erreurs, puis demande.
  await ctx.addCookies([cookie(await sessionFor(manager.id))]);
  await page.goto(BASE + "/fr/center");
  ok("gérant : formulaire de demande", (await page.getByLabel("Nom du centre").count()) === 1);
  await page.getByLabel("Nom du centre").fill("Centre E2E <b>");
  await page.getByLabel("Pays").selectOption("FR");
  await page.getByLabel(/J'accepte les conditions/).check();
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.locator("main [role=alert]").waitFor();
  ok("nom avec balises refusé", (await page.locator("main [role=alert]").textContent()).includes("nom du centre"));
  ok("après une erreur, la saisie est conservée", (await page.getByLabel("Pays").inputValue()) === "FR" && (await page.getByLabel(/J'accepte les conditions/).isChecked()));
  await page.getByLabel("Nom du centre").fill("Centre E2E");
  await page.getByLabel("Site web (facultatif)").fill("https://centre-e2e.test");
  await page.getByLabel("Numéro de TVA (facultatif)").fill("FR12345678901");
  await shot(page, "c02-formulaire");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.getByRole("heading", { name: /en cours de vérification/ }).waitFor();
  ok("demande envoyée : écran d'attente", true);
  ok("attente : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c03-attente");
  ok("menu (bureau) : lien vers l'espace centre", (await centerLinkCount(page)) === 1);

  // Page Compte : lien vers l'espace centre, suppression du compte refusée.
  await page.goto(BASE + "/fr/account");
  ok("compte : lien vers l'espace centre", (await page.getByRole("link", { name: /Ouvrir mon espace centre/ }).count()) === 1);
  await page.getByLabel("Tape DELETE pour confirmer").fill("DELETE");
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await page.locator("main [role=alert]").waitFor();
  ok("compte : suppression refusée tant que le centre est ouvert", (await page.locator("main [role=alert]").textContent()).includes("Ferme ton espace centre"));

  // Admin : la demande apparaît, validation.
  if (!admin) {
    ok("admin : un compte admin existe en base de développement", false, adminEmail);
  } else {
    const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
    await adminCtx.addCookies([cookie(await sessionFor(admin.id))]);
    const ap = await adminCtx.newPage();
    ap.on("pageerror", (e) => problems.push(String(e)));
    await ap.goto(BASE + "/admin/centers");
    const row = ap.getByRole("row", { name: /Centre E2E/ });
    ok("admin : demande listée avec l'adresse du gérant", (await row.count()) === 1 && (await row.textContent()).includes(email));
    await shot(ap, "c04-admin-demandes");
    await row.getByRole("button", { name: "Valider" }).click();
    await ap.waitForURL("**/admin/centers?status=pending");
    ok("admin : demande validée, sortie de la liste d'attente", (await ap.getByRole("row", { name: /Centre E2E/ }).count()) === 0);
    await adminCtx.close();
  }

  // Gérant : tableau de bord du centre validé.
  await page.goto(BASE + "/fr/center");
  ok("centre validé : tableau de bord", (await page.getByRole("heading", { name: "Centre E2E" }).count()) === 1 && (await page.textContent("main")).includes("Disponibles"));
  ok("tableau de bord : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c05-tableau-de-bord");

  // Achat d'un lot (paiement simulé en développement).
  await page.getByRole("link", { name: "Acheter des accès" }).click();
  await page.waitForURL("**/fr/center/buy");
  ok("achat : grille des lots, prix hors taxe au centime", /16,15/.test(await page.textContent("main")) && /1\s140,00/.test(await page.textContent("main")));
  ok("achat : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c06-achat");
  await page.getByRole("button", { name: "Acheter : Divemaster, Lot de 10", exact: true }).click();
  await page.waitForURL("**/fr/center/purchase?order=*");
  ok("retour de paiement : stock crédité", (await page.locator("main [role=status]").textContent()).includes("10 accès Divemaster"));
  await shot(page, "c07-retour-paiement");
  await page.getByRole("link", { name: "Retour à mon espace centre" }).click();
  await page.waitForURL("**/fr/center");
  const stockRow = page.getByRole("row", { name: /Divemaster/ }).first();
  ok("tableau de bord : 10 accès Divemaster en stock", /Divemaster\s*10/.test((await stockRow.textContent()).replace(/première.*$/, "")));
  ok("achats : lot listé", (await page.getByRole("listitem").filter({ hasText: "Lot de 10 · Divemaster" }).count()) === 1);
  await shot(page, "c08-tableau-de-bord-stock");

  // Invitations (étape 3) : envoi, refus d'adresses, liste.
  await page.getByRole("link", { name: "Inviter des élèves" }).click();
  await page.getByRole("heading", { name: "Inviter des élèves" }).waitFor();
  ok("inviter : 10 disponibles annoncés", (await page.textContent("main")).includes("10 disponibles"));
  await page.getByLabel("Adresses e-mail, une par ligne").fill(`${studentNew}\n${studentOld}\n${studentGone}\npas-une-adresse\n${email}`);
  await page.getByRole("button", { name: "Envoyer les invitations" }).click();
  await page.locator("main [role=status]").waitFor();
  ok("inviter : trois invitations envoyées", (await page.locator("main [role=status]").textContent()).includes("Invitations envoyées : 3"));
  const mainText = await page.textContent("main");
  ok("inviter : adresse invalide et adresse du gérant écartées", mainText.includes("pas-une-adresse : adresse invalide") && mainText.includes("ta propre adresse"));
  ok("inviter : liste vidée après l'envoi", (await page.getByLabel("Adresses e-mail, une par ligne").inputValue()) === "");
  ok("invitations : trois en attente", (await page.getByRole("listitem").filter({ hasText: "En attente" }).count()) === 3);
  ok("inviter : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c09-invitations");
  await page.getByRole("button", { name: `Annuler : ${studentGone}` }).click();
  await page.waitForURL("**/center/invite?m=cancelled");
  ok("invitations : boutons visibles sur mobile", await page.getByRole("button", { name: `Renvoyer : ${studentNew}` }).isVisible());
  ok("invitation annulée", (await page.getByRole("listitem").filter({ hasText: studentGone }).textContent()).includes("Annulée"));
  await page.goto(BASE + "/fr/center");
  ok("tableau de bord : 10 en stock, 2 en attente, 8 disponibles", (await stockCells(page)) === "10|2|8", await stockCells(page));

  // Jetons connus : on remplace l'empreinte stockée (l'e-mail de développement ne part que dans le journal du serveur).
  const tokenFor = async (to) => {
    const t = randomBytes(32).toString("base64url");
    await sql`update center_invitations set token_hash = ${hash(t)} where email = ${to}`;
    return t;
  };

  // Nouvelle adresse : la page ne consomme rien, le bouton crée le compte et ouvre la session.
  const sctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  const sp = await sctx.newPage();
  sp.on("pageerror", (e) => problems.push(String(e)));
  const tNew = await tokenFor(studentNew);
  await sp.goto(BASE + `/fr/invite?token=${tNew}`);
  ok("élève : page d'invitation du centre", (await sp.textContent("main")).includes("Centre E2E t'offre 30 jours"));
  ok("élève : partage non coché par défaut", !(await sp.getByLabel(/Partager ma progression avec Centre E2E/).isChecked()));
  ok("élève : ouvrir la page n'a rien consommé", (await sql`select status from center_invitations where email = ${studentNew}`)[0].status === "pending");
  ok("élève : pas de débordement horizontal sur mobile", await noOverflow(sp));
  await shot(sp, "e02-invitation");
  await sp.getByLabel(/Partager ma progression/).check();
  await sp.getByRole("button", { name: "Activer mon accès" }).click();
  await sp.waitForURL(/\/fr\/(welcome|dashboard)/);
  ok("élève : compte créé et connecté", (await sctx.cookies()).some((c) => c.name === "ot_session"));
  const [ent] = await sql`select e.tier, e.source, round(extract(epoch from e.ends_at - now()) / 86400) as days from entitlements e join users u on u.id = e.user_id where u.email = ${studentNew}`;
  ok("élève : 30 jours Divemaster offerts par le centre", ent?.tier === "divemaster" && ent.source === "center" && Number(ent.days) === 30);
  const [link] = await sql`select share_consent_at from center_students cs join users u on u.id = cs.user_id where u.email = ${studentNew}`;
  ok("élève : accord de partage enregistré", !!link?.share_consent_at);
  await sp.goto(BASE + `/fr/invite?token=${tNew}`);
  ok("élève : lien déjà utilisé", (await sp.textContent("main")).includes("Déjà activé"));

  // Session d'une autre adresse (l'ordinateur du centre) : invitation refusée.
  const tOld = await tokenFor(studentOld);
  await page.goto(BASE + `/fr/invite?token=${tOld}`);
  ok("mauvais compte connecté : invitation refusée", (await page.textContent("main")).includes("destinée à une autre adresse"));

  // Adresse déjà inscrite, avec un accès moniteur acheté en cours (le cas vécu en test manuel).
  await sql`insert into entitlements (user_id, tier, source, starts_at, ends_at) values (${oldUser.id}, 'instructor', 'purchase', now(), now() + interval '30 days')`;
  // Le lien d'invitation ne connecte pas, il faut un lien de connexion.
  const octx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  const op = await octx.newPage();
  op.on("pageerror", (e) => problems.push(String(e)));
  await op.goto(BASE + `/fr/invite?token=${tOld}`);
  ok("compte existant : lien de connexion demandé", (await op.textContent("main")).includes("Cette adresse a déjà un compte"));
  await op.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await op.waitForURL("**/fr/login/sent");
  const nextValue = decodeURIComponent((await octx.cookies()).find((c) => c.name === "ot_next")?.value ?? "");
  ok("compte existant : retour sur l'invitation prévu après connexion", nextValue.startsWith("invite:"), nextValue);
  // Comme après le lien magique : session ouverte, puis retour sur l'invitation.
  await octx.addCookies([cookie(await sessionFor(oldUser.id))]);
  await op.goto(BASE + `/fr/invite?id=${nextValue.slice("invite:".length)}`);
  await shot(op, "e04-ajout-compte");
  await op.getByRole("button", { name: "Ajouter à mon compte" }).click();
  await op.waitForURL("**/fr/dashboard");
  const [oldEnt] = await sql`select count(*)::int as n from entitlements where user_id = ${oldUser.id} and source = 'center'`;
  ok("compte existant : accès ajouté", oldEnt.n === 1);
  const [dm] = await sql`select round(extract(epoch from starts_at - now()) / 86400) as starts, round(extract(epoch from ends_at - now()) / 86400) as ends
    from entitlements where user_id = ${oldUser.id} and source = 'center'`;
  // Le droit est enregistré d'aujourd'hui à « fin du moniteur + 30 jours » : les 30 jours offerts s'ajoutent après le moniteur.
  ok("compte avec accès moniteur : 30 jours Divemaster ajoutés après le moniteur (fin à 60 jours)", Number(dm.ends) === 60, `${dm.starts} → ${dm.ends}`);
  await page.goto(BASE + "/fr/center/invite");
  ok("invitations : deux activées", (await page.getByRole("listitem").filter({ hasText: "Activée" }).count()) === 2);
  await page.goto(BASE + "/fr/center");
  ok("tableau de bord : 8 en stock, aucune en attente", (await stockCells(page)) === "8|0|8", await stockCells(page));

  // Élèves et prolongation (étape 4).
  await page.getByRole("link", { name: "Mes élèves" }).click();
  await page.getByRole("heading", { name: "Élèves" }).waitFor();
  ok("élèves : les deux élèves activés listés", (await page.getByRole("listitem").filter({ hasText: "@flow.test" }).count()) === 2);
  ok("élèves : partage affiché selon l'accord", (await page.getByRole("listitem").filter({ hasText: studentNew }).textContent()).includes("Partage sa progression")
    && (await page.getByRole("listitem").filter({ hasText: studentOld }).textContent()).includes("Ne partage pas"));
  ok("élèves : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c10-eleves");
  await page.getByRole("button", { name: `Prolonger de 30 jours : ${studentNew}` }).click();
  await page.waitForURL("**/center/students?m=extended*");
  ok("prolongation : confirmée", (await page.locator("main [role=status]").textContent()).includes("Accès prolongé jusqu'au"));
  const [ext] = await sql`select max(round(extract(epoch from e.ends_at - now()) / 86400)) as days, count(*)::int as n
    from entitlements e join users u on u.id = e.user_id where u.email = ${studentNew} and e.source = 'center'`;
  ok("prolongation : 30 jours ajoutés après l'accès offert (fin à 60 jours)", Number(ext.days) === 60 && ext.n === 2, `${ext.days} j, ${ext.n} droits`);
  await page.goto(BASE + "/fr/center");
  ok("prolongation : une unité de moins en stock", (await stockCells(page)) === "7|0|7", await stockCells(page));

  // Page Compte de l'élève : accès à venir, « offert par », partage.
  await op.goto(BASE + "/fr/account");
  const accountText = await op.textContent("main");
  ok("compte élève : Divemaster offert à venir après le moniteur", accountText.includes("à venir") && accountText.includes("offert par Centre E2E"));
  ok("compte élève : centre listé, sans partage", accountText.includes("Centre E2E ne voit pas ta progression"));
  ok("compte élève : pas de débordement horizontal sur mobile", await noOverflow(op));
  await shot(op, "e07-compte");
  await op.getByRole("button", { name: "Partager ma progression : Centre E2E" }).click();
  await op.getByText("Centre E2E voit ta progression.").waitFor();
  ok("compte élève : partage activé", true);
  await page.goto(BASE + "/fr/center/students");
  ok("élèves : le centre voit le nouvel accord", (await page.getByRole("listitem").filter({ hasText: studentOld }).textContent()).includes("Partage sa progression"));

  // Progression de l'élève (étape 5, écran C8).
  await page.getByRole("link", { name: `Voir la progression : ${studentOld}` }).click();
  await page.getByRole("heading", { name: studentOld }).waitFor();
  const progText = await page.textContent("main");
  ok("progression : scores, examens blancs et indicateur affichés", progText.includes("Scores par domaine") && progText.includes("Examens blancs") && progText.includes("Prêt pour l'examen ?"));
  ok("progression : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c11-progression");
  const progressUrl = page.url();
  await op.goto(BASE + "/fr/account");
  await op.getByRole("button", { name: "Arrêter le partage : Centre E2E" }).click();
  await op.getByText("Centre E2E ne voit pas ta progression.").waitFor();
  await page.goto(BASE + "/fr/center/students");
  ok("élèves : retrait de l'accord visible tout de suite", (await page.getByRole("listitem").filter({ hasText: studentOld }).textContent()).includes("Ne partage pas"));
  await page.goto(progressUrl);
  const offText = await page.textContent("main");
  ok("progression : accord retiré, plus rien de la progression", offText.includes("ne partage pas sa progression") && !offText.includes("Scores par domaine") && !offText.includes("Examens blancs"));
  const before404 = problems.length;
  ok("progression : élève d'un autre centre introuvable", (await page.goto(BASE + "/fr/center/students/inconnu"))?.status() === 404);
  problems.splice(before404); // le 404 attendu s'inscrit aussi dans la console
  await page.goto(BASE + "/fr/center");

  // Remboursement des accès inutilisés (étape 6) : écran de confirmation, puis stock à zéro.
  await page.getByRole("link", { name: /Rembourser les accès inutilisés du lot/ }).click();
  await page.waitForURL("**/center/refund?order=*");
  ok("remboursement : confirmation avec le nombre d'accès et le montant", /7 accès Divemaster jamais utilisés/.test(await page.textContent("main")) && /113,05/.test(await page.textContent("main")));
  ok("remboursement : pas de débordement horizontal sur mobile", await noOverflow(page));
  await shot(page, "c12-remboursement");
  await page.getByRole("button", { name: "Confirmer le remboursement" }).click();
  await page.waitForURL("**/center?m=refund-ok*");
  ok("remboursement : confirmé", (await page.locator("main [role=status]").textContent()).includes("Remboursement demandé pour 7 accès"));
  ok("remboursement : stock à zéro", (await stockCells(page)) === "0|0|0", await stockCells(page));
  ok("remboursement : plus de lien de remboursement", (await page.getByRole("link", { name: /Rembourser les accès inutilisés/ }).count()) === 0);

  // Réglages du centre (C10) : renommage immédiat.
  await page.getByLabel("Nom du centre").fill("Centre E2E Bis");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await page.getByText("Réglages enregistrés.").waitFor();
  await page.reload();
  await shot(page, "c15-tableau-de-bord-achats");
  ok("tableau de bord avec achats : pas de débordement horizontal sur mobile", await noOverflow(page));
  ok("réglages : nouveau nom affiché tout de suite, centre toujours validé", (await page.getByRole("heading", { name: "Centre E2E Bis" }).count()) === 1 && (await page.textContent("main")).includes("Disponibles"));

  // Admin : fiche du centre, journal, unités offertes, indicateurs.
  if (admin) {
    const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
    await adminCtx.addCookies([cookie(await sessionFor(admin.id))]);
    const ap = await adminCtx.newPage();
    ap.on("pageerror", (e) => problems.push(String(e)));
    await ap.goto(BASE + "/admin/centers?q=" + encodeURIComponent(email));
    const crow = ap.getByRole("row", { name: /Centre E2E Bis/ });
    ok("admin : recherche par adresse du gérant", (await crow.count()) === 1);
    ok("admin : unités achetées et activées dans la liste", (await crow.textContent()).includes("10 / 3"));
    await crow.getByRole("link", { name: "Centre E2E Bis" }).click();
    await ap.getByRole("heading", { name: "Centre E2E Bis" }).waitFor();
    const detail = await ap.textContent("main");
    ok("admin : fiche avec lots, élèves, invitations et journal", ["Lots (1)", "Élèves (2)", "Invitations (", "Journal des mouvements"].every((x) => detail.includes(x)));
    ok("admin : journal des mouvements complet", ["Crédit (paiement)", "Activation", "Prolongation", "Remboursement demandé"].every((x) => detail.includes(x)));
    ok("admin : renommage visible dans l'historique", detail.includes("center.renamed"));
    await shot(ap, "c13-admin-fiche");
    await ap.getByLabel("Unités").fill("2");
    await ap.getByLabel("Motif").last().fill("Essai e2e");
    await ap.getByRole("button", { name: "Offrir des unités" }).click();
    await ap.getByText("Unités offertes ajoutées au stock.").waitFor();
    ok("admin : unités offertes", (await ap.textContent("main")).includes("Unités offertes"));
    await ap.goto(BASE + "/admin/centers/indicators");
    ok("admin : indicateurs", (await ap.textContent("main")).includes("Taux d'activation"));
    await shot(ap, "c14-admin-indicateurs");
    // Ventes : chiffres des élèves et des centres en deux groupes titrés, total à part.
    await ap.goto(BASE + "/admin/sales");
    const groupText = async (name) => (await ap.getByRole("region", { name }).textContent()) ?? "";
    const pupils = await groupText("Élèves");
    const centersGroup = await groupText("Centres");
    ok("ventes : groupe élèves", ["Comptes", "Acheteurs", "Conversion", "Paiements", "CA élèves"].every((x) => pupils.includes(x)) && !pupils.includes("CA centres"));
    ok("ventes : groupe centres", ["Lots vendus", "CA centres"].every((x) => centersGroup.includes(x)) && !centersGroup.includes("CA élèves"));
    ok("ventes : total à part", (await ap.textContent("main")).includes("CA total") && !pupils.includes("CA total") && !centersGroup.includes("CA total"));
    await shot(ap, "c15-admin-ventes");
    await ap.setViewportSize({ width: 390, height: 844 });
    ok("ventes : pas de débordement sur téléphone", await noOverflow(ap));
    await shot(ap, "c15b-admin-ventes-mobile");
    await adminCtx.close();
    await page.reload();
    ok("unités offertes : visibles dans le stock du centre", (await stockCells(page)) === "2|0|2", await stockCells(page));
  }

  // Fermeture.
  await page.getByLabel("Tape CLOSE pour confirmer").fill("CLOSE");
  await page.getByRole("button", { name: "Fermer l'espace centre" }).click();
  await page.getByRole("heading", { name: /est fermé/ }).waitFor();
  ok("fermeture : espace centre fermé", true);
  ok("fermeture : plus de lien Centre dans le menu", (await centerLinkCount(page)) === 0);

  // Conditions des centres.
  await page.goto(BASE + "/fr/legal/centers");
  ok("conditions des centres publiées", (await page.textContent("main")).includes("may not be resold"));

  ok("aucune erreur dans la console du navigateur", problems.length === 0, problems.slice(0, 3).join(" | "));
} finally {
  await browser?.close();
  await sql`delete from sessions where token_hash in ${sql(createdSessions.length ? createdSessions : ["-"])} or user_id = ${manager.id}`;
  const centers = await sql`select public_id from dive_centers where manager_user_id = ${manager.id}`;
  for (const c of centers) await sql`delete from audit_log where target = ${"center:" + c.public_id}`;
  const students = await sql`select id from users where email in ${sql([studentNew, studentOld, studentGone])}`;
  const sids = students.map((u) => u.id).concat([-1]);
  await sql`delete from sessions where user_id in ${sql(sids)}`;
  await sql`delete from magic_tokens where user_id in ${sql(sids)}`;
  await sql`delete from entitlements where user_id in ${sql(sids)}`;
  await sql`delete from center_students where user_id in ${sql(sids)}`;
  await sql`delete from audit_log where actor_user_id in ${sql(sids.concat([manager.id]))}`;
  await sql`delete from center_unit_movements where center_id in (select id from dive_centers where manager_user_id = ${manager.id})`;
  await sql`delete from center_invitations where center_id in (select id from dive_centers where manager_user_id = ${manager.id})`;
  await sql`delete from center_orders where center_id in (select id from dive_centers where manager_user_id = ${manager.id})`;
  await sql`delete from dive_centers where manager_user_id = ${manager.id}`;
  await sql`delete from users where id = ${manager.id} or id in ${sql(sids)}`;
  await sql.end();
}
console.log(failures === 0 ? "\nParcours centre : tout passe." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
