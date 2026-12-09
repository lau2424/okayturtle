// Tests de sécurité de docs/16-plan-de-test.md qui n'étaient couverts par aucun autre script :
// en-têtes, cookies, lien magique (empreinte, expiration, fréquence), énumération, pages d'admin,
// texte saisi par un candidat affiché en texte brut, secrets dans le code envoyé au navigateur, service worker.
// Lit les e-mails dans le journal du serveur de développement, comme e2e-synergy.mjs.
// Usage : node --env-file=.env.local scripts/e2e-security.mjs [journal du serveur]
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
const adminEmail = (process.env.ADMIN_EMAILS || "").split(",")[0].trim().toLowerCase();
let failures = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!cond) failures++; };
const hash = (t) => createHash("sha256").update(t).digest("hex");

const logStart = statSync(LOG).size;
function loginMails(address) {
  return readFileSync(LOG).subarray(logStart).toString("utf8").split("\n").flatMap((line) => {
    let m; try { m = JSON.parse(line).message; } catch { m = line; }
    if (typeof m !== "string" || !m.includes(`[dev e-mail] à ${address}\n`) || !m.includes("lien de connexion")) return [];
    return [m.match(/https?:\/\/\S+token=[A-Za-z0-9_-]+/)?.[0]].filter(Boolean);
  });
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
const known = `e2e-sec-connu-${stamp}@flow.test`;
const unknown = `e2e-sec-inconnu-${stamp}@flow.test`;
const limited = `e2e-sec-limite-${stamp}@flow.test`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  const page = await ctx.newPage();

  // ---- En-têtes -----------------------------------------------------------------------------
  const res = await page.request.get(BASE + "/fr");
  const h = res.headers();
  const csp = h["content-security-policy"] ?? "";
  ok("en-tête : CSP avec nonce, sans script en ligne autorisé", /script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/.test(csp) && !/script-src[^;]*'unsafe-inline'/.test(csp), csp.slice(0, 80));
  ok("en-tête : CSP interdit l'intégration dans un cadre et les objets", csp.includes("frame-ancestors 'none'") && csp.includes("object-src 'none'"));
  ok("en-tête : nonce différent à chaque page", (await page.request.get(BASE + "/fr")).headers()["content-security-policy"] !== csp);
  ok("en-têtes de sécurité présents", h["x-content-type-options"] === "nosniff" && h["x-frame-options"] === "DENY"
    && h["referrer-policy"] === "strict-origin-when-cross-origin" && (h["strict-transport-security"] ?? "").includes("max-age=")
    && (h["permissions-policy"] ?? "").includes("camera=()"));
  ok("en-tête : la technologie du serveur n'est pas annoncée", !h["x-powered-by"]);

  // ---- Énumération et fréquence ---------------------------------------------------------------
  // Compte confirmé pour l'adresse « connue ».
  await sql`insert into users (public_id, email, email_canonical, verified_at, locale, profile_asked_at)
    values (${randomBytes(16).toString("base64url")}, ${known}, ${known}, now(), 'fr', now())`;
  const ask = async (address) => {
    await page.goto(BASE + "/fr/login");
    await page.getByLabel("Adresse e-mail").fill(address);
    const t0 = Date.now();
    await page.getByRole("button", { name: "Recevoir mon lien" }).click();
    await page.waitForURL("**/fr/login/sent");
    return { ms: Date.now() - t0, text: await page.textContent("main") };
  };
  const a = await ask(known);
  const b = await ask(unknown);
  ok("énumération : même page pour une adresse connue et inconnue", a.text === b.text);
  ok("énumération : délais de réponse comparables", Math.abs(a.ms - b.ms) < 1500, `${a.ms} ms / ${b.ms} ms`);

  for (let i = 0; i < 4; i++) await ask(limited);
  await waitLoginMail(limited, 3);
  await new Promise((r) => setTimeout(r, 1000));
  ok("fréquence : au-delà de 3 demandes par adresse, plus d'e-mail, même réponse", loginMails(limited).length === 3, `${loginMails(limited).length} e-mails`);

  // ---- Lien magique ------------------------------------------------------------------------
  const link = await waitLoginMail(known, 1);
  const token = new URL(link).searchParams.get("token");
  const rows = await sql`select token_hash from magic_tokens where user_id = (select id from users where email = ${known})`;
  ok("lien magique : seule l'empreinte est en base, jamais le jeton", rows.some((r) => r.token_hash === hash(token)) && rows.every((r) => r.token_hash !== token));
  await sql`update magic_tokens set expires_at = now() - interval '1 minute' where token_hash = ${hash(token)}`;
  await page.goto(link);
  await page.getByRole("button", { name: "Me connecter" }).click();
  await page.getByText("Ce lien est invalide ou a expiré").waitFor();
  ok("lien magique expiré : refusé", !(await ctx.cookies()).some((c) => c.name === "ot_session"));

  // Lien valable : cookie de session.
  await ask(known);
  const link2 = await waitLoginMail(known, 2);
  await page.goto(link2);
  await page.getByRole("button", { name: "Me connecter" }).click();
  await page.waitForURL(/\/fr\/(dashboard|welcome|start)/);
  const session = (await ctx.cookies()).find((c) => c.name === "ot_session");
  ok("cookie de session : HttpOnly, SameSite=Lax, chemin racine", !!session && session.httpOnly && session.sameSite === "Lax" && session.path === "/");
  ok("cookie de session : jeton stocké en empreinte seulement", (await sql`select count(*)::int as n from sessions where token_hash = ${session.value}`)[0].n === 0
    && (await sql`select count(*)::int as n from sessions where token_hash = ${hash(session.value)}`)[0].n === 1);

  // ---- Admin : tout est introuvable pour un candidat ---------------------------------------------
  const adminPaths = ["/admin", "/admin/questions", "/admin/users", "/admin/users/export", "/admin/sales", "/admin/centers", "/admin/centers/indicators", "/admin/journal", "/admin/formats"];
  const statuses = [];
  for (const p of adminPaths) statuses.push((await page.request.get(BASE + p, { maxRedirects: 0 })).status());
  ok("admin : chaque page répond 404 à un candidat connecté", statuses.every((s) => s === 404), statuses.join(","));
  const anon = await browser.newContext();
  const anonStatuses = [];
  for (const p of adminPaths) anonStatuses.push((await anon.request.get(BASE + p, { maxRedirects: 0 })).status());
  ok("admin : chaque page répond 404 à un visiteur", anonStatuses.every((s) => s === 404), anonStatuses.join(","));
  await anon.close();

  // ---- Texte saisi par un candidat, affiché à l'admin ----------------------------------------------
  const [admin] = await sql`select id from users where email = ${adminEmail} and role = 'admin'`;
  if (admin) {
    const [q] = await sql`select id from questions order by id limit 1`;
    const [u] = await sql`select id from users where email = ${known}`;
    const marker = `e2e-sec-${stamp}`;
    await sql`insert into reports (public_id, user_id, question_id, locale, kind, comment, proposed_text)
      values (${randomBytes(16).toString("base64url")}, ${u.id}, ${q.id}, 'fr', 'translation', ${marker}, ${`<img src=x onerror="window.__xss=1"><b id="${marker}">gras</b>`})`;
    const tok = randomBytes(32).toString("base64url");
    await sql`insert into sessions (user_id, token_hash, expires_at) values (${admin.id}, ${hash(tok)}, now() + interval '10 minutes')`;
    const actx = await browser.newContext();
    await actx.addCookies([{ name: "ot_session", value: tok, url: BASE, httpOnly: true, sameSite: "Lax" }]);
    const ap = await actx.newPage();
    await ap.goto(BASE + "/admin");
    const shown = await ap.getByText(`<b id="${marker}">gras</b>`, { exact: false }).count();
    ok("admin : texte proposé par un candidat affiché en texte brut", shown >= 1 && (await ap.locator(`#${marker}`).count()) === 0 && !(await ap.evaluate(() => window.__xss)));
    await actx.close();
    await sql`delete from sessions where token_hash = ${hash(tok)}`;
    await sql`delete from reports where comment = ${marker}`;
  } else {
    ok("admin : un compte admin existe en base de développement", false, adminEmail);
  }

  // ---- Code envoyé au navigateur : aucun secret ----------------------------------------------------
  const env = readFileSync(".env.local", "utf8").split("\n").map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean)
    // Valeurs publiques par nature : adresse du site, expéditeur, identité légale affichée sur le site.
    .filter(([, k]) => !["APP_URL", "EMAIL_FROM"].includes(k) && !k.startsWith("LEGAL_"))
    .filter(([, k, v]) => !k.startsWith("NEXT_PUBLIC_") && v.trim().length >= 12 && !/^(https?:\/\/localhost|1|0|true|false)$/i.test(v.trim()))
    .map(([, k, v]) => [k, v.trim().replace(/^["']|["']$/g, "")]);
  const scripts = new Set();
  for (const p of ["/fr", "/fr/guide", "/fr/pricing", "/fr/dashboard", "/fr/center"]) {
    await page.goto(BASE + p);
    for (const src of await page.locator("script[src]").evaluateAll((els) => els.map((e) => e.src))) scripts.add(src);
  }
  const leaks = [];
  for (const src of scripts) {
    const body = await (await page.request.get(src)).text();
    for (const [k, v] of env) if (body.includes(v)) leaks.push(k);
  }
  ok("code du navigateur : aucune valeur secrète de l'environnement", leaks.length === 0 && scripts.size > 0, leaks.length ? leaks.join(", ") : `${scripts.size} fichiers, ${env.length} secrets cherchés`);

  // ---- Service worker : rien en cache -------------------------------------------------------------
  const sw = await (await page.request.get(BASE + "/sw.js")).text();
  const code = sw.replace(/\/\/.*$/gm, "");
  ok("service worker : aucune mise en cache, aucune réponse interceptée", !/caches\./.test(code) && !/\.respondWith\(/.test(code));
  ok("service worker : servi sans cache", ((await page.request.get(BASE + "/sw.js")).headers()["cache-control"] ?? "").includes("no-store"));
} catch (e) {
  ok("contrôles sans erreur inattendue", false, String(e).split("\n")[0]);
} finally {
  await browser?.close();
  const ids = (await sql`select id from users where email in ${sql([known, unknown, limited])}`).map((u) => u.id).concat([-1]);
  await sql`delete from audit_log where actor_user_id in ${sql(ids)}`;
  await sql`delete from users where id in ${sql(ids)}`;
  await sql.end();
}
console.log(failures === 0 ? "\nSécurité : tout passe." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
