import "server-only";
import { Resend } from "resend";
import { isProd } from "./config";
import type { Locale } from "./i18n/config";

const copy: Record<string, { subject: string; intro: string; cta: string; outro: string }> = {
  en: {
    subject: "Your Okay Turtle login link",
    intro: "Use this link to log in. It works once and expires in 15 minutes.",
    cta: "Log in",
    outro: "If you did not ask for this, you can ignore this email.",
  },
  fr: {
    subject: "Ton lien de connexion Okay Turtle",
    intro: "Utilise ce lien pour te connecter. Il fonctionne une seule fois et expire dans 15 minutes.",
    cta: "Me connecter",
    outro: "Si tu n'as rien demandé, ignore cet e-mail.",
  },
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendMagicLinkEmail(to: string, url: string, locale: Locale, idempotencyKey: string): Promise<void> {
  const c = copy[locale] ?? copy.en;
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    if (isProd) throw new Error("RESEND_API_KEY manquant en production");
    // Développement uniquement : le lien n'est jamais journalisé en production.
    console.log(`\n[dev e-mail] à ${to}\n${c.subject}\n${url}\n`);
    return;
  }

  const safeUrl = escapeHtml(url);
  const resend = new Resend(key);
  const { error } = await resend.emails.send(
    {
      from: process.env.EMAIL_FROM || "Okay Turtle <login@example.test>",
      to,
      subject: c.subject,
      text: `${c.intro}\n\n${url}\n\n${c.outro}`,
      html: `<div style="font-family:system-ui,sans-serif;color:#213E6D;background:#FBE9D8;padding:32px">
<div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:32px">
<p style="font-size:20px;font-weight:700;margin:0 0 16px">Okay Turtle</p>
<p>${escapeHtml(c.intro)}</p>
<p style="margin:28px 0"><a href="${safeUrl}" style="background:#D25C46;color:#fff;font-weight:700;font-size:18px;text-decoration:none;padding:14px 24px;border-radius:999px">${escapeHtml(c.cta)}</a></p>
<p style="font-size:13px;color:#555">${escapeHtml(c.outro)}</p>
</div></div>`,
    },
    { idempotencyKey },
  );
  // Ne jamais faire remonter le détail au client.
  if (error) throw new Error("Envoi d'e-mail impossible");
}

const FROM = () => process.env.EMAIL_FROM || "Okay Turtle <login@example.test>";

/**
 * E-mail d'information au gabarit du site. Tous les textes sont échappés ici :
 * les noms de centre et les motifs saisis par l'admin peuvent contenir n'importe quoi.
 */
async function sendNotice(
  to: string | string[],
  msg: { subject: string; paragraphs: string[]; cta?: { label: string; url: string } },
  idempotencyKey?: string,
): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const text = [...msg.paragraphs, ...(msg.cta ? [msg.cta.url] : [])].join("\n\n");
  if (!key) {
    if (isProd) throw new Error("RESEND_API_KEY manquant en production");
    console.log(`\n[dev e-mail] à ${Array.isArray(to) ? to.join(", ") : to}\n${msg.subject}\n${text}\n`);
    return;
  }
  const button = msg.cta
    ? `<p style="margin:28px 0"><a href="${escapeHtml(msg.cta.url)}" style="background:#D25C46;color:#fff;font-weight:700;font-size:18px;text-decoration:none;padding:14px 24px;border-radius:999px">${escapeHtml(msg.cta.label)}</a></p>`
    : "";
  const html = `<div style="font-family:system-ui,sans-serif;color:#213E6D;background:#FBE9D8;padding:32px">
<div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:32px">
<p style="font-size:20px;font-weight:700;margin:0 0 16px">Okay Turtle</p>
${msg.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
${button}
</div></div>`;
  const { error } = await new Resend(key).emails.send(
    { from: FROM(), to, subject: msg.subject, text, html },
    idempotencyKey ? { idempotencyKey } : undefined,
  );
  if (error) throw new Error("Envoi d'e-mail impossible");
}

/** Alerte aux administrateurs : un centre demande un espace. Aucune donnée du gérant, seulement le nom du centre. */
export async function sendCenterAppliedAlert(to: string[], centerName: string, adminUrl: string): Promise<void> {
  if (to.length === 0) return;
  await sendNotice(to, {
    subject: "Okay Turtle : nouvelle demande d'espace centre",
    paragraphs: [`Le centre « ${centerName} » demande un espace centre. Il attend ta validation.`],
    cta: { label: "Voir les demandes", url: adminUrl },
  });
}

const centerDecisionCopy = {
  en: {
    approved: { subject: "Your dive center space is approved", body: "Your dive center space « {name} » is approved. You can now buy access for your students." },
    refused: { subject: "Your dive center space was not approved", body: "Your dive center space « {name} » was not approved." },
    suspended: { subject: "Your dive center space is suspended", body: "Your dive center space « {name} » is suspended. Access already given to your students stays open." },
    reason: "Reason: {note}",
    cta: "Open my center space",
  },
  fr: {
    approved: { subject: "Ton espace centre est validé", body: "Ton espace centre « {name} » est validé. Tu peux maintenant acheter des accès pour tes élèves." },
    refused: { subject: "Ton espace centre n'a pas été validé", body: "Ton espace centre « {name} » n'a pas été validé." },
    suspended: { subject: "Ton espace centre est suspendu", body: "Ton espace centre « {name} » est suspendu. Les accès déjà ouverts à tes élèves restent valables." },
    reason: "Motif : {note}",
    cta: "Ouvrir mon espace centre",
  },
} as const;

/** Décision de l'admin sur un espace centre, envoyée au gérant dans sa langue (anglais à défaut). */
export async function sendCenterDecisionEmail(
  to: string,
  locale: string,
  decision: "approved" | "refused" | "suspended",
  centerName: string,
  note: string | null,
  url: string,
): Promise<void> {
  const c = locale === "fr" ? centerDecisionCopy.fr : centerDecisionCopy.en;
  await sendNotice(to, {
    subject: c[decision].subject,
    paragraphs: [c[decision].body.replace("{name}", centerName), ...(note ? [c.reason.replace("{note}", note)] : [])],
    cta: { label: c.cta, url },
  });
}

/** Alerte envoyée aux administrateurs à chaque connexion à l'admin. Aucun lien ni jeton dans ce message. */
export async function sendAdminLoginAlert(to: string[], ip: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key || to.length === 0) return;
  const when = new Date().toISOString();
  const { error } = await new Resend(key).emails.send({
    from: process.env.EMAIL_FROM || "Okay Turtle <login@example.test>",
    to,
    subject: "Okay Turtle : connexion à l'administration",
    text: `Une connexion à l'administration vient d'avoir lieu.\n\nDate (UTC) : ${when}\nAdresse IP : ${ip}\n\nSi ce n'est pas toi, bloque l'accès au serveur et change le mot de passe de ta boîte e-mail.`,
  });
  if (error) throw new Error("Envoi d'e-mail impossible");
}
