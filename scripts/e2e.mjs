// Parcours complet dans un vrai navigateur, sur le serveur de développement.
// Usage : node --env-file=.env.local scripts/e2e.mjs <journal du serveur | -> <dossier des captures>
// Avec « - » : le lien de connexion n'est pas lu dans le journal, son jeton est fixé en base.
import { chromium } from "playwright";
import postgres from "postgres";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const [LOG, SHOTS] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const problems = [];
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
const shot = async (page, name) => {
  if (!SHOTS) return;
  // Attend la fin de l'hydratation : la capture modifie le style du curseur de saisie.
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, caret: "initial" });
};

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
page.on("pageerror", (e) => problems.push(String(e)));

await page.goto(BASE + "/");
ok("redirection vers la langue du navigateur", page.url().endsWith("/fr"), page.url());
await shot(page, "01-accueil-mobile");
await page.getByRole("link", { name: "Commencer gratuitement" }).first().click();
await page.waitForURL("**/fr/start");
await shot(page, "02-federations");
await page.getByRole("link", { name: /FFESSM/ }).click();
await page.waitForURL("**/fr/start/*");
await shot(page, "03-niveaux");
await page.getByRole("button", { name: "Choisir" }).first().click();
await page.waitForURL("**/fr/login");

const email = `e2e-${Date.now()}@flow.test`;
await page.getByLabel("Adresse e-mail").fill(email);
await page.getByRole("button", { name: "Recevoir mon lien" }).click();
await page.waitForURL("**/fr/login/sent");
await page.waitForTimeout(700);
let link;
if (LOG && LOG !== "-" && existsSync(LOG)) {
  link = [...readFileSync(LOG, "utf8").matchAll(/http:\/\/localhost:3000\/fr\/login\/verify\?token=[A-Za-z0-9_-]+/g)].at(-1)[0];
} else {
  const db = postgres(process.env.DATABASE_URL, { max: 1 });
  const token = randomBytes(32).toString("base64url");
  const updated = await db`update magic_tokens set token_hash = ${createHash("sha256").update(token).digest("hex")}
    where used_at is null and user_id = (select id from users where email = ${email}) returning id`;
  await db.end();
  if (updated.length !== 1) throw new Error("Lien de connexion introuvable en base");
  link = `${BASE}/fr/login/verify?token=${token}`;
}
await page.goto(link);
await page.getByRole("button", { name: "Me connecter" }).click();
await page.waitForURL("**/fr/welcome");
ok("première connexion : écran de bienvenue", (await page.textContent("main")).includes("Faisons connaissance"));
ok("bienvenue : aucun champ obligatoire, pas de bouton pour passer", (await page.locator("main [required]").count()) === 0 && (await page.getByRole("button", { name: /Passer/ }).count()) === 0);
ok("accord e-mails non coché par défaut", !(await page.getByRole("checkbox").isChecked()));
await shot(page, "03b-bienvenue");
await page.getByLabel("Prénom").fill("Camille");
await page.getByLabel("Tranche d'âge").selectOption("25-34");
await page.getByLabel("Pays").selectOption("FR");
await page.getByLabel("Nombre de plongées").selectOption("60-100");
await page.getByRole("button", { name: "Continuer" }).click();
await page.waitForURL("**/fr/dashboard");
ok("connexion puis niveau choisi appliqué", (await page.textContent("main")).includes("FFESSM"));
await shot(page, "04-tableau-de-bord-vide");

// Séance d'entraînement
// Le bouton « Commencer » lance directement 20 questions ; « Séance libre » laisse choisir la taille.
ok("tableau de bord : première séance proposée", (await page.getByRole("button", { name: /Commencer/ }).count()) >= 1);
await page.getByRole("link", { name: /Séance libre/ }).click();
await page.waitForURL("**/fr/practice");
ok("tailles de séance : 20 et 30 seulement", (await page.locator("input[name=size]").count()) === 2);
await page.getByText("30", { exact: true }).click();
await page.getByText("20", { exact: true }).click();
await page.getByRole("button", { name: /Commencer/ }).click();
await page.waitForURL("**/fr/attempt/*");
await shot(page, "05-question");

// Aucune bonne réponse ne doit être dans la page avant de répondre.
const before = await page.content();
ok("page de question sans explication ni marque de bonne réponse", !before.includes("choice-right") && !/Explication/.test(await page.textContent("main")));

let answered = 0;
// Clavier : les flèches déplacent la sélection dans le groupe de propositions.
await page.getByRole("radio").first().focus();
await page.keyboard.press("ArrowDown");
ok("clavier : la flèche sélectionne la proposition suivante", (await page.getByRole("radio").nth(1).getAttribute("aria-checked")) === "true");

for (let i = 0; i < 20; i++) {
  await page.getByRole("radio").nth(i % 4).click();
  await page.getByRole("button", { name: "Vérifier ma réponse" }).click();
  await page.getByText("Explication", { exact: true }).first().waitFor();
  answered++;
  if (i === 0) {
    ok("correction affichée avec libellé", /Correct|Incorrect/.test(await page.textContent("main")));
    await shot(page, "06-correction");
    await page.getByRole("button", { name: "Traduction incorrecte" }).click();
    await page.getByLabel("Qu'est-ce qui ne va pas ?").fill("Test de signalement");
    await page.getByLabel("Ton texte corrigé").fill("<b>Texte proposé</b>");
    await page.getByRole("button", { name: "Envoyer" }).click();
    await page.getByText("Merci. On regarde ça.").waitFor();
    ok("signalement de traduction envoyé", true);
  }
  const next = page.getByRole("button", { name: "Question suivante" });
  if (await next.count()) { await next.click(); await page.waitForURL(`**n=${i + 2}`); }
  else { await page.getByRole("link", { name: "Voir mes résultats" }).click(); break; }
}
await page.waitForURL("**/result");
ok("séance de 20 questions terminée", answered === 20, String(answered));
ok("revue : signalement possible depuis les résultats", (await page.getByRole("button", { name: "Signaler une erreur" }).count()) === 20);
await shot(page, "07-resultats");

// Quota gratuit épuisé par les 20 réponses
await page.goto(BASE + "/fr/practice");
await page.getByRole("button", { name: /Commencer/ }).click();
await page.waitForURL("**/fr/practice?e=quota");
ok("quota gratuit épuisé après 20 réponses", true);

// Pages légales et export des données
await page.getByRole("link", { name: "Conditions" }).click();
await page.waitForURL("**/fr/legal/terms");
ok("conditions générales affichées, marquées comme projet", (await page.textContent("main")).includes("Projet de texte"));
const exported = await page.request.get(BASE + "/api/account/export");
const data = await exported.json();
ok("export : profil saisi, sans accord e-mails", data.profile.firstName === "Camille" && data.profile.country === "FR" && data.profile.marketingEmailsAcceptedAt === null);
ok("export admin de la base refusé à un candidat", (await page.request.get(BASE + "/admin/users/export")).status() === 404);
ok("export des données : compte et séances, sans identifiant interne", exported.status() === 200 && data.account.email === email && data.sessions.length === 1 && !/"(id|userId)":\s*\d/.test(JSON.stringify(data)));

// Examen blanc verrouillé, puis paiement simulé
await page.goto(BASE + "/fr/exam");
ok("examen blanc verrouillé pour un compte gratuit", (await page.textContent("main")).includes("accès complet"));
await page.goto(BASE + "/fr/pricing");
await shot(page, "08-tarifs");
await page.getByRole("button", { name: "Obtenir l'accès" }).first().click();
await page.getByText("Coche la case pour continuer.").waitFor();
ok("achat refusé sans renonciation cochée", true);
await page.getByRole("checkbox").first().check();
await page.getByRole("button", { name: "Obtenir l'accès" }).first().click();
await page.waitForURL("**/fr/checkout/return**");
ok("retour de paiement : accès actif", (await page.textContent("main")).includes("Ton accès est actif"));

// Examen blanc
await page.goto(BASE + "/fr/exam");
await page.getByRole("button", { name: "Commencer l'examen" }).click();
await page.waitForURL("**/fr/attempt/*");
await page.getByRole("timer").waitFor();
await page.getByRole("radio").first().click();
await page.getByText("Enregistrée").waitFor();
ok("examen : réponse enregistrée sans correction", !(await page.content()).includes("choice-right"));
await shot(page, "09-examen");
await page.getByRole("link", { name: "Suivante" }).click();
await page.waitForURL("**q=2");
page.once("dialog", (d) => d.accept());
await page.getByRole("button", { name: "Terminer l'examen" }).click();
await page.waitForURL("**/result");
ok("examen terminé et corrigé avec le seuil", (await page.textContent("main")).includes("Seuil de réussite"));
await page.waitForTimeout(2500);
ok("examen clos : pas de boucle de redirection", page.url().endsWith("/result"));
await shot(page, "10-resultat-examen");
await page.goto(BASE + "/fr/dashboard");
await shot(page, "11-tableau-de-bord");
await page.goto(BASE + "/fr/history");
await shot(page, "12-historique");

// Bureau et arabe
const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p2 = await wide.newPage();
p2.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
ok("export refusé sans session", (await p2.request.get(BASE + "/api/account/export")).status() === 401);
await p2.goto(BASE + "/en");
await shot(p2, "13-home-desktop");
await p2.goto(BASE + "/ar");
// L'arabe n'a pas encore d'interface : la page s'affiche en anglais, de gauche à droite, et n'est pas indexée.
ok("arabe pas encore traduit : anglais, de gauche à droite, non indexé", (await p2.getAttribute("html", "dir")) === "ltr" && (await p2.getAttribute("html", "lang")) === "en" && (await p2.locator('meta[name=robots][content*=noindex]').count()) === 1);
await shot(p2, "14-home-arabe");

ok("aucune erreur dans la console du navigateur", problems.length === 0, problems.slice(0, 3).join(" | "));
await browser.close();
process.exit(failures === 0 ? 0 : 1);
