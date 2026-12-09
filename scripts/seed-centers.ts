// Centres de plongée et élèves de démonstration, pour la base de développement.
//   npm run db:seed:centers            recrée les données de démonstration, puis les affiche
//   npm run db:seed:centers -- --list  affiche seulement
// La recréation écrit aussi comptes-demo.md (ignoré par git) : comptes et liens d'invitation valides.
// Toutes les adresses finissent par @demo.test : seules elles sont effacées puis recréées.
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { and, eq, inArray, like, sql } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";

const DOMAIN = "@demo.test";
const DAY = 86_400_000;
const pid = () => randomBytes(16).toString("base64url");
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const ago = (days: number) => new Date(Date.now() - days * DAY);

type Tier = "divemaster" | "instructor";
type StudentPlan = {
  name: string;
  tier: Tier;
  state: "activated" | "pending" | "expired" | "cancelled" | "failed";
  daysAgo: number; // envoi de l'invitation ; activation le même jour
  share?: boolean;
};
type CenterPlan = {
  manager: string; name: string; country: string; locale: "en" | "fr"; status: string; note?: string; website?: string; vat?: string;
  lots: { tier: Tier; size: number; unitCents: number; paidDaysAgo: number }[];
  students: StudentPlan[];
};

const PLANS: CenterPlan[] = [
  {
    manager: "gerant-bluelagoon", name: "Blue Lagoon Divers", country: "TH", locale: "en", status: "approved",
    website: "https://bluelagoon.demo.test", vat: "TH0105551234567",
    lots: [
      { tier: "divemaster", size: 30, unitCents: 1425, paidDaysAgo: 40 },
      { tier: "instructor", size: 10, unitCents: 2465, paidDaysAgo: 10 },
    ],
    students: [
      { name: "anna", tier: "divemaster", state: "activated", daysAgo: 35, share: true },
      { name: "ben", tier: "divemaster", state: "activated", daysAgo: 20, share: true },
      { name: "chloe", tier: "divemaster", state: "activated", daysAgo: 12, share: false },
      { name: "david", tier: "divemaster", state: "activated", daysAgo: 6, share: true },
      { name: "emma", tier: "divemaster", state: "activated", daysAgo: 2, share: false },
      { name: "felix", tier: "instructor", state: "activated", daysAgo: 8, share: true },
      { name: "giulia", tier: "instructor", state: "activated", daysAgo: 3, share: true },
      { name: "hugo", tier: "divemaster", state: "pending", daysAgo: 4 },
      { name: "ines", tier: "divemaster", state: "pending", daysAgo: 1 },
      { name: "jack", tier: "instructor", state: "pending", daysAgo: 2 },
      { name: "kim", tier: "divemaster", state: "expired", daysAgo: 20 },
      { name: "liam", tier: "divemaster", state: "cancelled", daysAgo: 9 },
    ],
  },
  {
    manager: "gerant-cotebleue", name: "Plongée Côte Bleue", country: "FR", locale: "fr", status: "approved",
    website: "https://cotebleue.demo.test", vat: "FR12345678901",
    lots: [
      { tier: "divemaster", size: 10, unitCents: 1615, paidDaysAgo: 200 },
      { tier: "divemaster", size: 1, unitCents: 1900, paidDaysAgo: 5 },
    ],
    students: [
      { name: "manon", tier: "divemaster", state: "activated", daysAgo: 150, share: true },
      { name: "nicolas", tier: "divemaster", state: "activated", daysAgo: 25, share: true },
      { name: "oceane", tier: "divemaster", state: "activated", daysAgo: 10, share: false },
      { name: "paul", tier: "divemaster", state: "activated", daysAgo: 1, share: true },
      { name: "quentin", tier: "divemaster", state: "pending", daysAgo: 3 },
      { name: "rose", tier: "divemaster", state: "pending", daysAgo: 0 },
      { name: "sami", tier: "divemaster", state: "failed", daysAgo: 2 },
    ],
  },
  {
    manager: "gerant-redsea", name: "Red Sea Pro Center", country: "EG", locale: "en", status: "pending",
    lots: [], students: [],
  },
  {
    manager: "gerant-atoll", name: "Atoll Dive School", country: "MV", locale: "en", status: "suspended",
    note: "Paiement contesté, en cours de vérification.",
    lots: [{ tier: "divemaster", size: 10, unitCents: 1615, paidDaysAgo: 60 }],
    students: [
      { name: "tom", tier: "divemaster", state: "activated", daysAgo: 50, share: false },
      { name: "uma", tier: "divemaster", state: "pending", daysAgo: 5 },
    ],
  },
];

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(client, { schema });

async function cleanup() {
  const users = (await db.select({ id: schema.users.id }).from(schema.users).where(like(schema.users.email, `%${DOMAIN}`))).map((u) => u.id);
  if (users.length === 0) return;
  const centers = (await db.select({ id: schema.diveCenters.id }).from(schema.diveCenters).where(inArray(schema.diveCenters.managerUserId, users))).map((c) => c.id);
  await db.delete(schema.entitlements).where(inArray(schema.entitlements.userId, users));
  await db.delete(schema.sessions).where(inArray(schema.sessions.userId, users));
  await db.delete(schema.magicTokens).where(inArray(schema.magicTokens.userId, users));
  await db.delete(schema.auditLog).where(inArray(schema.auditLog.actorUserId, users));
  if (centers.length) {
    // Un compte hors démo a pu activer une invitation d'un centre de démo : son accès reste, détaché du lot et de l'invitation.
    await db.execute(sql`
      update entitlements set center_order_id = null, center_invitation_id = null
      where center_order_id in (select id from center_orders where center_id in ${sql.raw(`(${centers.join(",")})`)})
         or center_invitation_id in (select id from center_invitations where center_id in ${sql.raw(`(${centers.join(",")})`)})
    `);
    await db.delete(schema.centerStudents).where(inArray(schema.centerStudents.centerId, centers));
    await db.delete(schema.centerUnitMovements).where(inArray(schema.centerUnitMovements.centerId, centers));
    await db.delete(schema.centerInvitations).where(inArray(schema.centerInvitations.centerId, centers));
    await db.delete(schema.centerOrders).where(inArray(schema.centerOrders.centerId, centers));
    await db.delete(schema.diveCenters).where(inArray(schema.diveCenters.id, centers));
  }
  await db.delete(schema.centerStudents).where(inArray(schema.centerStudents.userId, users));
  await db.delete(schema.users).where(inArray(schema.users.id, users));
}

async function seed(): Promise<Map<string, string>> {
  const links = new Map<string, string>(); // adresse → lien d'invitation, pour les invitations en attente
  const levels = await db
    .select({ id: schema.levels.id, tier: schema.levels.tier })
    .from(schema.levels)
    .innerJoin(schema.federations, eq(schema.federations.id, schema.levels.federationId))
    .where(and(eq(schema.levels.active, true), eq(schema.federations.active, true)));
  const levelFor = (tier: Tier) => levels.find((l) => l.tier === tier)?.id ?? null;
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

  for (const plan of PLANS) {
    const managerEmail = plan.manager + DOMAIN;
    const [manager] = await db
      .insert(schema.users)
      .values({ publicId: pid(), email: managerEmail, emailCanonical: managerEmail, verifiedAt: ago(90), locale: plan.locale, profileAskedAt: ago(90) })
      .returning({ id: schema.users.id });
    const [center] = await db
      .insert(schema.diveCenters)
      .values({
        publicId: pid(), managerUserId: manager.id, name: plan.name, country: plan.country, vatNumber: plan.vat ?? null, website: plan.website ?? null,
        emailLocale: plan.locale, status: plan.status, reviewNote: plan.note ?? null, reviewedAt: plan.status === "pending" ? null : ago(80), createdAt: ago(85),
      })
      .returning({ id: schema.diveCenters.id });

    // Lots payés, du plus ancien au plus récent.
    const lots: { id: number; tier: Tier; left: number; expiresAt: Date }[] = [];
    for (const lot of plan.lots) {
      const paidAt = ago(lot.paidDaysAgo);
      const expiresAt = new Date(paidAt.getTime() + 365 * DAY);
      const net = lot.unitCents * lot.size;
      const [row] = await db
        .insert(schema.centerOrders)
        .values({
          publicId: pid(), centerId: center.id, tier: lot.tier, packSize: lot.size, unitPriceCents: lot.unitCents,
          amountCents: plan.country === "FR" ? Math.round(net * 1.2) : net, currency: "eur", status: "paid", paidAt, expiresAt, createdAt: paidAt,
        })
        .returning({ id: schema.centerOrders.id });
      await db.insert(schema.centerUnitMovements).values({ centerId: center.id, orderId: row.id, kind: "credit", quantity: lot.size, actorUserId: manager.id, createdAt: paidAt });
      lots.push({ id: row.id, tier: lot.tier, left: lot.size, expiresAt });
    }

    for (const s of plan.students) {
      const email = `eleve-${s.name}${DOMAIN}`;
      const sentAt = ago(s.daysAgo);
      const token = randomBytes(32).toString("base64url");
      const expiresAt = s.state === "expired" ? ago(s.daysAgo - 14) : new Date(sentAt.getTime() + 14 * DAY);
      const status = s.state === "expired" ? "pending" : s.state; // une invitation expirée se lit sur sa date
      const [inv] = await db
        .insert(schema.centerInvitations)
        .values({
          publicId: pid(), centerId: center.id, email, emailCanonical: email, tier: s.tier, levelId: levelFor(s.tier),
          locale: plan.locale, tokenHash: hash(token), expiresAt, status, sentAt, createdAt: sentAt,
        })
        .returning({ id: schema.centerInvitations.id });
      if (s.state === "pending") links.set(email, `${appUrl}/${plan.locale}/invite?token=${token}`);
      if (s.state !== "activated") continue;

      // Activation : unité prise dans le lot du palier qui expire le plus tôt.
      const lot = lots.filter((l) => l.tier === s.tier && l.left > 0).sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())[0];
      if (!lot) throw new Error(`Plus d'unité ${s.tier} pour ${plan.name}`);
      lot.left--;
      await db.update(schema.centerOrders).set({ unitsUsed: sql`${schema.centerOrders.unitsUsed} + 1` }).where(eq(schema.centerOrders.id, lot.id));
      const [student] = await db
        .insert(schema.users)
        .values({ publicId: pid(), email, emailCanonical: email, verifiedAt: sentAt, locale: plan.locale, levelId: levelFor(s.tier), createdAt: sentAt })
        .returning({ id: schema.users.id });
      await db.insert(schema.entitlements).values({
        userId: student.id, tier: s.tier, source: "center", startsAt: sentAt, endsAt: new Date(sentAt.getTime() + 30 * DAY),
        centerOrderId: lot.id, centerInvitationId: inv.id,
      });
      await db.update(schema.centerInvitations).set({ status: "activated", activatedAt: sentAt, userId: student.id, orderId: lot.id }).where(eq(schema.centerInvitations.id, inv.id));
      await db.insert(schema.centerUnitMovements).values({
        centerId: center.id, orderId: lot.id, kind: "activation", quantity: -1, userId: student.id, actorUserId: student.id, invitationId: inv.id, createdAt: sentAt,
      });
      await db.insert(schema.centerStudents).values({ centerId: center.id, userId: student.id, shareConsentAt: s.share ? sentAt : null, createdAt: sentAt });
    }
  }
  return links;
}

// ---------- Affichage ----------

const STATE_FR: Record<string, string> = { pending: "en attente", expired: "expirée", activated: "activée", cancelled: "annulée", failed: "échec d'envoi" };
const STATUS_FR: Record<string, string> = { approved: "validé", pending: "en attente de validation", refused: "refusé", suspended: "suspendu", closed: "fermé" };
const TIER_FR: Record<string, string> = { divemaster: "Divemaster", instructor: "Moniteur" };
const date = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—");
const bold = (s: string) => (process.stdout.isTTY ? `\x1b[1m${s}\x1b[0m` : s);
const dim = (s: string) => (process.stdout.isTTY ? `\x1b[2m${s}\x1b[0m` : s);

function table(head: string[], rows: string[][]) {
  const width = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]) => "  " + r.map((c, i) => c.padEnd(width[i])).join("  ");
  console.log(bold(line(head)));
  console.log("  " + width.map((w) => "─".repeat(w)).join("  "));
  for (const r of rows) console.log(line(r));
}

async function list(links: Map<string, string>) {
  const centers = await db
    .select({ id: schema.diveCenters.id, name: schema.diveCenters.name, country: schema.diveCenters.country, status: schema.diveCenters.status, note: schema.diveCenters.reviewNote, manager: schema.users.email })
    .from(schema.diveCenters)
    .innerJoin(schema.users, eq(schema.users.id, schema.diveCenters.managerUserId))
    .where(like(schema.users.email, `%${DOMAIN}`))
    .orderBy(schema.diveCenters.id);

  for (const c of centers) {
    console.log(`\n${bold(c.name)} (${c.country}) · ${STATUS_FR[c.status] ?? c.status}${c.note ? ` · « ${c.note} »` : ""}`);
    console.log(`  Gérant : ${c.manager}`);

    const stock = await client<{ tier: string; stock: number; pending: number }[]>`
      select t.tier,
        coalesce((select sum(pack_size - units_used - units_refunding - units_refunded) from center_orders
                  where center_id = ${c.id} and tier = t.tier and status = 'paid' and expires_at > now()), 0)::int as stock,
        (select count(*) from center_invitations where center_id = ${c.id} and tier = t.tier and status = 'pending' and expires_at > now())::int as pending
      from (values ('divemaster'), ('instructor')) as t(tier)`;
    console.log("  Accès : " + stock.map((s) => `${TIER_FR[s.tier]} ${s.stock} en stock, ${s.pending} en attente, ${Math.max(0, s.stock - s.pending)} disponibles`).join(" · "));

    const lots = await db.select().from(schema.centerOrders).where(eq(schema.centerOrders.centerId, c.id)).orderBy(schema.centerOrders.paidAt);
    if (lots.length) {
      console.log(dim("  Lots"));
      table(["Palier", "Taille", "Utilisés", "Restants", "Payé le", "Expire le", "Prix HT/accès"], lots.map((l) => [
        TIER_FR[l.tier], String(l.packSize), String(l.unitsUsed), String(l.packSize - l.unitsUsed - l.unitsRefunding - l.unitsRefunded),
        date(l.paidAt), date(l.expiresAt), `${(l.unitPriceCents / 100).toFixed(2).replace(".", ",")} €`,
      ]));
    }

    const invs = await db
      .select({ inv: schema.centerInvitations, endsAt: schema.entitlements.endsAt, share: schema.centerStudents.shareConsentAt, revoked: schema.centerStudents.shareRevokedAt })
      .from(schema.centerInvitations)
      .leftJoin(schema.entitlements, eq(schema.entitlements.centerInvitationId, schema.centerInvitations.id))
      .leftJoin(schema.centerStudents, and(eq(schema.centerStudents.centerId, schema.centerInvitations.centerId), eq(schema.centerStudents.userId, schema.centerInvitations.userId)))
      .where(eq(schema.centerInvitations.centerId, c.id))
      .orderBy(schema.centerInvitations.sentAt);
    if (invs.length) {
      console.log(dim("  Élèves et invitations"));
      table(["E-mail", "Palier", "État", "Envoyée le", "Accès jusqu'au", "Partage"], invs.map(({ inv, endsAt, share, revoked }) => {
        const state = inv.status === "pending" && inv.expiresAt.getTime() <= Date.now() ? "expired" : inv.status;
        return [
          inv.email, TIER_FR[inv.tier], STATE_FR[state] ?? state, date(inv.sentAt),
          endsAt ? date(endsAt) + (endsAt.getTime() < Date.now() ? " (fini)" : "") : "—",
          inv.status !== "activated" ? "—" : share && !revoked ? "oui" : "non",
        ];
      }));
    }
  }

  if (links.size) {
    console.log(`\n${bold("Liens d'invitation en attente")} ${dim("(à ouvrir dans une fenêtre privée, sans session)")}`);
    for (const [email, url] of links) console.log(`  ${email}\n    ${url}`);
  }
  console.log(`\n${dim("Connexion d'un gérant ou d'un élève : /fr/login avec son adresse, le lien de connexion s'affiche dans le terminal de npm run dev.")}`);
}

const FILE = "comptes-demo.md";

/** Fichier des comptes de démonstration, réécrit à chaque recréation (les liens d'invitation changent). */
async function writeAccountsFile(links: Map<string, string>) {
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const rows = await db
    .select({ inv: schema.centerInvitations, center: schema.diveCenters.name, endsAt: schema.entitlements.endsAt, share: schema.centerStudents.shareConsentAt })
    .from(schema.centerInvitations)
    .innerJoin(schema.diveCenters, eq(schema.diveCenters.id, schema.centerInvitations.centerId))
    .leftJoin(schema.entitlements, eq(schema.entitlements.centerInvitationId, schema.centerInvitations.id))
    .leftJoin(schema.centerStudents, and(eq(schema.centerStudents.centerId, schema.centerInvitations.centerId), eq(schema.centerStudents.userId, schema.centerInvitations.userId)))
    .where(like(schema.centerInvitations.email, `%${DOMAIN}`))
    .orderBy(schema.diveCenters.id, schema.centerInvitations.sentAt);
  const out: string[] = [
    "# Comptes de démonstration des centres",
    "",
    `Généré par \`npm run db:seed:centers\` le ${new Date().toLocaleString("fr-FR")}. Réécrit à chaque recréation : les liens d'invitation changent.`,
    "",
    `Connexion : ${appUrl}/fr/login avec l'adresse, le lien de connexion s'affiche dans le terminal de \`npm run dev\`.`,
    "",
    "## Gérants",
    "",
    "| Centre | Pays | État | E-mail |",
    "|---|---|---|---|",
    ...PLANS.map((p) => `| ${p.name} | ${p.country} | ${STATUS_FR[p.status] ?? p.status} | \`${p.manager}${DOMAIN}\` |`),
    "",
    "## Élèves avec un compte",
    "",
    "| Centre | E-mail | Accès | Fin d'accès | Partage |",
    "|---|---|---|---|---|",
    ...rows.filter((r) => r.inv.status === "activated").map((r) =>
      `| ${r.center} | \`${r.inv.email}\` | ${TIER_FR[r.inv.tier]} | ${date(r.endsAt)}${r.endsAt && r.endsAt.getTime() < Date.now() ? " (fini)" : ""} | ${r.share ? "oui" : "non"} |`),
    "",
    "## Invitations sans compte",
    "",
    "Ouvrir le lien dans une fenêtre privée. Se connecter par /login avec ces adresses créerait un compte vide.",
    "",
    "| Centre | E-mail | Accès | État | Lien |",
    "|---|---|---|---|---|",
    ...rows.filter((r) => r.inv.status !== "activated").map((r) => {
      const state = r.inv.status === "pending" && r.inv.expiresAt.getTime() <= Date.now() ? "expired" : r.inv.status;
      const link = links.get(r.inv.email);
      return `| ${r.center} | \`${r.inv.email}\` | ${TIER_FR[r.inv.tier]} | ${STATE_FR[state] ?? state} | ${link ? `[ouvrir](${link})` : "—"} |`;
    }),
    "",
  ];
  writeFileSync(FILE, out.join("\n"));
  console.log(`Fichier des comptes écrit : ${FILE}`);
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Données de démonstration interdites en production");
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) throw new Error(`Refusé : la base visée (${host}) n'est pas locale.`);
  let links = new Map<string, string>();
  if (!process.argv.includes("--list")) {
    await cleanup();
    links = await seed();
    console.log(`Données de démonstration recréées (${PLANS.length} centres).`);
  }
  await list(links);
  if (links.size) await writeAccountsFile(links);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => client.end());
