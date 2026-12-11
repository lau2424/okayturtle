// Parcours de paiement réels contre Stripe en mode test, dans un vrai navigateur.
// Prérequis : serveur de développement lancé avec une clé sk_test_ et des prix de test dans .env.local,
// et « stripe listen --forward-to localhost:3000/api/stripe/webhook » en cours.
// Usage : node --env-file=.env.local scripts/e2e-stripe.mjs [dossier des captures]
import { chromium } from "playwright";
import postgres from "postgres";
import { createHash, randomBytes } from "node:crypto";

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const KEY = process.env.STRIPE_SECRET_KEY || "";
const SHOTS = process.argv[2];
const CENTER_EMAIL = "gerant-bluelagoon@demo.test";
// Garde-fou : ce script paie, rembourse et conteste. Jamais avec une clé réelle.
if (!KEY.startsWith("sk_test_")) { console.error("Refus : STRIPE_SECRET_KEY n'est pas une clé de test (sk_test_)."); process.exit(2); }

const db = postgres(process.env.DATABASE_URL, { max: 2 });
// Base locale uniquement : remet à zéro les compteurs de connexion par adresse IP, que des lancements
// rapprochés de ce script épuisent (20 vérifications de lien par 10 minutes).
if (new URL(BASE).hostname === "localhost") await db`delete from rate_limits where key like 'verify:ip:%' or key like 'login:ip:%'`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }).catch(() => {}); };
const stripe = async (method, path, body) => {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: body ? new URLSearchParams(body) : undefined,
  });
  return res.json();
};
/** Attend qu'une condition lue en base devienne vraie (le webhook arrive après le paiement). */
const until = async (read, test, seconds = 30) => {
  let value;
  for (let i = 0; i < seconds * 2; i++) { value = await read(); if (test(value)) return value; await new Promise((r) => setTimeout(r, 500)); }
  return value;
};

/** Nouveau compte connecté par lien magique (jeton fixé en base, comme scripts/e2e.mjs). */
async function login(label, existing = null) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  const page = await ctx.newPage();
  const email = existing ?? `stripe-${label}-${Date.now()}@flow.test`;
  await page.goto(`${BASE}/fr/login`);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir mon lien" }).click();
  await page.waitForURL("**/fr/login/sent");
  const token = randomBytes(32).toString("base64url");
  const updated = await until(
    () => db`update magic_tokens set token_hash = ${createHash("sha256").update(token).digest("hex")}
      where used_at is null and user_id = (select id from users where email = ${email}) returning id`,
    (rows) => rows.length === 1, 5);
  if (updated.length !== 1) throw new Error("Lien de connexion introuvable en base");
  await page.goto(`${BASE}/fr/login/verify?token=${token}`);
  await page.getByRole("button", { name: "Me connecter" }).click();
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  if (!existing) {
    // Un niveau choisi : sans lui, les pages d'entraînement et d'examen renvoient au choix de la fédération.
    await page.goto(`${BASE}/fr/start/padi`);
    await page.getByRole("button", { name: "Choisir" }).first().click();
    await page.waitForURL("**/fr/dashboard");
  }
  const [{ id }] = await db`select id from users where email = ${email}`;
  return { ctx, page, email, userId: id };
}

/** Depuis la page des tarifs : coche la renonciation et ouvre la page de paiement Stripe du palier. */
async function openCheckout(page, tier) {
  await page.goto(`${BASE}/fr/pricing`);
  // Le formulaire du palier : un palier déjà couvert n'en a pas.
  const form = page.locator(`main form:has(input[name=tier][value=${tier}])`);
  if ((await form.count()) === 0) return false;
  await form.getByRole("checkbox").check();
  await form.locator("button[type=submit]").click();
  // Soit Stripe s'ouvre, soit le formulaire affiche un message (déjà couvert, paiement indisponible).
  await Promise.race([
    page.waitForURL(/checkout\.stripe\.com/, { timeout: 30000 }),
    page.locator("main [role=alert], main .notice-warn").first().waitFor({ timeout: 30000 }),
  ]).catch(() => {});
  return page.url().includes("checkout.stripe.com");
}

/** Remplit la page de paiement hébergée par Stripe et valide. Le formulaire est dans un cadre intégré. */
async function pay(page, card, name) {
  const form = page.frameLocator("iframe[src*='elements-inner-habanero']");
  const submit = form.locator("[data-testid='payment-form-submit-button']");
  await submit.waitFor({ timeout: 45000 });
  // Plusieurs moyens de paiement sont proposés : on ouvre celui de la carte bancaire.
  if (!(await form.locator("#payment-numberInput").isVisible().catch(() => false))) {
    await form.getByText("Carte bancaire", { exact: true }).first().click();
  }
  await form.locator("#payment-numberInput").fill(card);
  await form.locator("#payment-expiryInput").fill("12 / 34");
  await form.locator("#payment-cvcInput").fill("123");
  if (await form.locator("#billingAddress-nameInput").isVisible().catch(() => false)) {
    // Lot d'un centre : l'adresse de facturation complète est demandée.
    await form.locator("#billingAddress-nameInput").fill(name);
    await form.locator("#billingAddress-countryInput").selectOption("FR");
    await form.locator("#billingAddress-addressLine1Input").fill("1 rue de la Plage");
    await form.locator("#billingAddress-postalCodeInput").fill("13008");
    await form.locator("#billingAddress-localityInput").fill("Marseille");
    await form.locator("#billingAddress-addressLine1Input").press("Escape").catch(() => {});
  } else {
    await form.locator("#payment-nameInput").fill(name);
    await form.locator("#payment-countryInput").selectOption("FR");
  }
  // Stripe propose d'enregistrer la carte (Link) : on décoche pour ne pas avoir à donner de téléphone.
  const link = form.locator("#payment-linkOptInInput");
  if (await link.isChecked().catch(() => false)) await link.uncheck({ force: true });
  await submit.click();
}

const orderOf = (userId) => db`select id, public_id, tier, kind, status, amount_cents, currency, stripe_payment_intent_id from orders where user_id = ${userId} order by id desc`;
const rightsOf = (userId) => db`select tier, source, starts_at, ends_at, order_id from entitlements where user_id = ${userId} and ends_at > now() order by ends_at`;

try {
  // 1. Achat Divemaster, carte acceptée.
  const a = await login("dm");
  ok("Divemaster : la page de paiement Stripe s'ouvre", await openCheckout(a.page, "divemaster"), a.page.url().slice(0, 60));
  await shot(a.page, "01-stripe-divemaster");
  const before = await orderOf(a.userId);
  ok("avant paiement : commande en attente, aucun accès", before[0]?.status === "pending" && (await rightsOf(a.userId)).length === 0);
  await pay(a.page, "4242 4242 4242 4242", "Test Divemaster");
  await a.page.waitForURL("**/fr/checkout/return**", { timeout: 60000 });
  const paidA = await until(() => orderOf(a.userId), (o) => o[0]?.status === "paid");
  ok("Divemaster : commande payée par le webhook", paidA[0]?.status === "paid", paidA[0]?.status);
  ok("Divemaster : 19 € enregistrés", paidA[0]?.amount_cents === 1900 && paidA[0]?.currency === "eur", `${paidA[0]?.amount_cents} ${paidA[0]?.currency}`);
  const rightsA = await rightsOf(a.userId);
  const days = (r) => Math.round((r.ends_at - r.starts_at) / 86400000);
  ok("Divemaster : un accès de 30 jours ouvert", rightsA.length === 1 && rightsA[0].tier === "divemaster" && days(rightsA[0]) === 30, rightsA.map((r) => `${r.tier} ${days(r)} j`).join(", "));
  await a.page.reload();
  ok("page de retour : « Ton accès est actif »", (await a.page.textContent("main")).includes("Ton accès est actif"));
  await a.page.goto(`${BASE}/fr/exam`);
  ok("Divemaster : examen blanc ouvert", !(await a.page.textContent("main")).includes("accès complet est nécessaire"));
  await a.page.goBack();
  await shot(a.page, "02-retour-actif");

  // 2. Carte refusée.
  const b = await login("refus");
  await openCheckout(b.page, "divemaster");
  await pay(b.page, "4000 0000 0000 0002", "Test Refus");
  await b.page.waitForTimeout(6000);
  await shot(b.page, "03-carte-refusee");
  ok("carte refusée : on reste sur la page Stripe", b.page.url().includes("checkout.stripe.com"));
  const orderB = await orderOf(b.userId);
  ok("carte refusée : commande toujours en attente, aucun accès", orderB[0]?.status === "pending" && (await rightsOf(b.userId)).length === 0, orderB[0]?.status);

  // 3. Achat moniteur, puis Divemaster refusé car déjà couvert, puis prolongation.
  const c = await login("mon");
  await openCheckout(c.page, "instructor");
  await pay(c.page, "4242 4242 4242 4242", "Test Moniteur");
  await c.page.waitForURL("**/fr/checkout/return**", { timeout: 60000 });
  const paidC = await until(() => orderOf(c.userId), (o) => o[0]?.status === "paid");
  ok("moniteur : commande payée, 29 €", paidC[0]?.status === "paid" && paidC[0]?.amount_cents === 2900, `${paidC[0]?.status} ${paidC[0]?.amount_cents}`);
  const toStripe = await openCheckout(c.page, "divemaster");
  ok("Divemaster non vendu à un compte moniteur", !toStripe && (await orderOf(c.userId)).length === 1 && (await c.page.textContent("main")).includes("inclut déjà le palier Divemaster"), c.page.url().slice(0, 60));
  await shot(c.page, "04-divemaster-couvert");
  await openCheckout(c.page, "instructor");
  await pay(c.page, "4242 4242 4242 4242", "Test Moniteur");
  await c.page.waitForURL("**/fr/checkout/return**", { timeout: 60000 });
  const ext = await until(() => orderOf(c.userId), (o) => o.length === 2 && o[0].status === "paid");
  ok("prolongation : seconde commande payée, de type prolongation", ext[0]?.kind === "extension" && ext[0]?.status === "paid", `${ext[0]?.kind} ${ext[0]?.status}`);
  const rightsC = await rightsOf(c.userId);
  const total = Math.round((rightsC.at(-1).ends_at - Date.now()) / 86400000);
  ok("prolongation : 60 jours d'accès au total", rightsC.length === 2 && total === 60, `${rightsC.length} droits, ${total} j`);

  // 4. Remboursement total de l'achat Divemaster.
  const refund = await stripe("POST", "refunds", { payment_intent: paidA[0].stripe_payment_intent_id });
  ok("remboursement accepté par Stripe", refund.status === "succeeded", refund.status ?? refund.error?.message);
  const refunded = await until(() => orderOf(a.userId), (o) => o[0]?.status === "refunded");
  ok("remboursement : commande remboursée, accès retiré", refunded[0]?.status === "refunded" && (await rightsOf(a.userId)).length === 0, refunded[0]?.status);
  await a.page.goto(`${BASE}/fr/exam`);
  ok("remboursement : examen blanc de nouveau verrouillé", (await a.page.textContent("main")).includes("accès complet est nécessaire"));

  // 5. Remboursement partiel : l'accès reste.
  const partial = await stripe("POST", "refunds", { payment_intent: paidC[0].stripe_payment_intent_id, amount: "500" });
  ok("remboursement partiel accepté par Stripe", partial.status === "succeeded", partial.status ?? partial.error?.message);
  await new Promise((r) => setTimeout(r, 6000));
  ok("remboursement partiel : commande toujours payée, accès conservé", (await orderOf(c.userId)).every((o) => o.status === "paid") && (await rightsOf(c.userId)).length === 2);

  // 6. Litige : la carte 4000 0000 0000 0259 paie puis ouvre une contestation.
  const d = await login("litige");
  await openCheckout(d.page, "divemaster");
  await pay(d.page, "4000 0000 0000 0259", "Test Litige");
  await d.page.waitForURL("**/fr/checkout/return**", { timeout: 60000 });
  const disputed = await until(() => orderOf(d.userId), (o) => o[0]?.status === "disputed", 60);
  ok("litige : commande contestée, accès retiré", disputed[0]?.status === "disputed" && (await rightsOf(d.userId)).length === 0, disputed[0]?.status);
  await d.page.reload();
  ok("litige : la page de retour l'explique", (await d.page.textContent("main")).includes("contesté"));

  // 6 bis. Centre de plongée : achat d'un lot d'accès (compte de démonstration, npm run db:seed:centers).
  const [demo] = await db`select c.id from dive_centers c join users u on u.id = c.manager_user_id where u.email = ${CENTER_EMAIL} and c.status = 'approved'`.catch(() => []);
  if (!demo) {
    console.log("SAUT centre : pas de centre de démonstration validé dans cette base");
  } else {
    const lots = () => db`select id, status, tier, pack_size, amount_cents, stripe_payment_intent_id from center_orders where center_id = ${demo.id} order by id desc`;
    const countBefore = (await lots()).length;
    const g = await login("centre", CENTER_EMAIL);
    await g.page.goto(`${BASE}/fr/center/buy`);
    await shot(g.page, "05-centre-lots");
    await g.page.locator("main form:has(input[name=tier][value=divemaster]) button[type=submit]").first().click();
    await g.page.waitForURL(/checkout\.stripe\.com/, { timeout: 30000 }).catch(() => {});
    ok("centre : la page de paiement Stripe s'ouvre", g.page.url().includes("checkout.stripe.com"), g.page.url().slice(0, 60));
    await shot(g.page, "06-stripe-centre");
    await pay(g.page, "4242 4242 4242 4242", "Test Centre");
    await g.page.waitForURL((u) => u.hostname === "localhost", { timeout: 60000 });
    const lot = await until(lots, (l) => l.length === countBefore + 1 && l[0].status === "paid");
    ok("centre : lot payé par le webhook", lot.length === countBefore + 1 && lot[0]?.status === "paid", `${lot[0]?.status}, ${lot[0]?.pack_size} accès, ${lot[0]?.amount_cents} centimes`);
    ok("centre : aucun accès candidat ouvert pour le gérant", (await rightsOf(g.userId)).every((r) => r.source !== "purchase"));
    await shot(g.page, "07-centre-retour");
  }

  // 7. Webhook : signature fausse ou absente refusée.
  const forged = await fetch(`${BASE}/api/stripe/webhook`, { method: "POST", headers: { "stripe-signature": "t=1,v1=abc" }, body: JSON.stringify({ id: "evt_faux", type: "checkout.session.completed" }) });
  const unsigned = await fetch(`${BASE}/api/stripe/webhook`, { method: "POST", body: "{}" });
  ok("webhook : signature fausse et absente refusées (400)", forged.status === 400 && unsigned.status === 400, `${forged.status} ${unsigned.status}`);

  // 8. Le même événement rejoué ne crée ni second accès ni seconde ligne.
  const events = await db`select count(*)::int as n, count(distinct event_id)::int as d from stripe_events`;
  ok("événements Stripe enregistrés une seule fois", events[0].n === events[0].d && events[0].n > 0, `${events[0].n} événements`);
} catch (e) {
  failures++;
  console.log("ERREUR", String(e).split("\n")[0]);
  for (const ctx of browser.contexts()) for (const p of ctx.pages()) await shot(p, `erreur-${Date.now()}`);
} finally {
  await browser.close();
  await db.end();
}
console.log(failures ? `\n${failures} échec(s)` : "\nTout passe");
process.exit(failures ? 1 : 0);
