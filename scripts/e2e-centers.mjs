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
  ok("achats : lot listé", (await page.getByRole("row", { name: /Lot de 10 ·/ }).count()) === 1);
  await shot(page, "c08-tableau-de-bord-stock");

  // Fermeture.
  await page.getByLabel("Tape CLOSE pour confirmer").fill("CLOSE");
  await page.getByRole("button", { name: "Fermer l'espace centre" }).click();
  await page.getByRole("heading", { name: /est fermé/ }).waitFor();
  ok("fermeture : espace centre fermé", true);
  ok("fermeture : plus de lien Centre dans le menu", (await centerLinkCount(page)) === 0);

  // Conditions des centres.
  await page.goto(BASE + "/fr/legal/centers");
  ok("conditions des centres publiées", (await page.textContent("main")).includes("revendre"));

  ok("aucune erreur dans la console du navigateur", problems.length === 0, problems.slice(0, 3).join(" | "));
} finally {
  await browser?.close();
  await sql`delete from sessions where token_hash in ${sql(createdSessions.length ? createdSessions : ["-"])} or user_id = ${manager.id}`;
  const centers = await sql`select public_id from dive_centers where manager_user_id = ${manager.id}`;
  for (const c of centers) await sql`delete from audit_log where target = ${"center:" + c.public_id}`;
  await sql`delete from center_unit_movements where center_id in (select id from dive_centers where manager_user_id = ${manager.id})`;
  await sql`delete from center_orders where center_id in (select id from dive_centers where manager_user_id = ${manager.id})`;
  await sql`delete from dive_centers where manager_user_id = ${manager.id}`;
  await sql`delete from users where id = ${manager.id}`;
  await sql.end();
}
console.log(failures === 0 ? "\nParcours centre : tout passe." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
