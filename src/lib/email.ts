import "server-only";
import { createHash } from "node:crypto";
import { Resend } from "resend";
import { isProd } from "./config";
import type { Locale } from "./i18n/config";
import { fill } from "./fill";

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

/** Alerte aux administrateurs sur un lot qui demande une action à la main (par exemple payé par un centre fermé). */
export async function sendAdminCenterAlert(to: string[], subject: string, text: string, adminUrl: string): Promise<void> {
  if (to.length === 0) return;
  await sendNotice(to, { subject, paragraphs: [text], cta: { label: "Ouvrir la fiche du centre", url: adminUrl } });
}

const centerDecisionCopy = {
  en: {
    approved: { subject: "Your dive center space is approved", body: "Your dive center space “{name}” is approved. You can now buy access for your students." },
    refused: { subject: "Your dive center space was not approved", body: "Your dive center space “{name}” was not approved." },
    suspended: { subject: "Your dive center space is suspended", body: "Your dive center space “{name}” is suspended. Access already given to your students stays open." },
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
    paragraphs: [fill(c[decision].body, { name: centerName }), ...(note ? [fill(c.reason, { note })] : [])],
    cta: { label: c.cta, url },
  });
}

const invitationCopy = {
  en: {
    subject: "{center} gives you 30 days to prepare your dive exam",
    p1: "{center} gives you 30 days of access to Okay Turtle, the practice tool for professional diving theory exams.",
    p2: "Access: {tier}.",
    p3: "Your 30 days start when you activate your access. This link is valid for 14 days.",
    cta: "Activate my access",
    outro: "If you do not know this dive center, you can ignore this email.",
    reminderSubject: "Reminder: {center} gives you 30 days to prepare your dive exam",
    reminderP3: "Your 30 days start when you activate your access. Your invitation is still waiting: the link expires on {date}.",
  },
  fr: {
    subject: "{center} t'offre 30 jours pour préparer ton examen de plongée",
    p1: "{center} t'offre 30 jours d'accès à Okay Turtle, l'entraînement aux examens théoriques de plongée professionnelle.",
    p2: "Accès : {tier}.",
    p3: "Tes 30 jours commencent quand tu actives ton accès. Ce lien est valable 14 jours.",
    cta: "Activer mon accès",
    outro: "Si tu ne connais pas ce centre, ignore cet e-mail.",
    reminderSubject: "Rappel : {center} t'offre 30 jours pour préparer ton examen de plongée",
    reminderP3: "Tes 30 jours commencent quand tu actives ton accès. Ton invitation t'attend toujours : le lien expire le {date}.",
  },
} as const;

/** `key` : identifiant unique de cet envoi (empreinte du jeton), pour l'idempotence et pour signaler les échecs. */
/** `reminderUntil` : rappel d'une invitation toujours en attente, avec la date d'expiration du lien. */
export type InvitationEmail = { to: string; locale: string; centerName: string; tierLabel: string; url: string; key: string; reminderUntil?: Date };

function longDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

function invitationMessage(m: InvitationEmail) {
  // Les autres langues n'ont pas encore de texte : l'anglais sert en attendant (docs/21, « E-mails »).
  const c = m.locale === "fr" ? invitationCopy.fr : invitationCopy.en;
  const put = (x: string) =>
    fill(x, { center: m.centerName, tier: m.tierLabel, date: m.reminderUntil ? longDate(m.reminderUntil, m.locale) : "" });
  const r = !!m.reminderUntil;
  return {
    subject: put(r ? c.reminderSubject : c.subject),
    paragraphs: [put(c.p1), put(c.p2), put(r ? c.reminderP3 : c.p3)],
    cta: { label: c.cta, url: m.url },
    outro: c.outro,
  };
}

/**
 * Invitations d'un centre, envoyées par lots de 100 (envoi groupé de Resend).
 * Retourne les clés des messages qui n'ont pas pu partir, pour les marquer en échec.
 */
export async function sendInvitationEmails(messages: InvitationEmail[]): Promise<Set<string>> {
  const failed = new Set<string>();
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (isProd) {
      for (const m of messages) failed.add(m.key);
      return failed;
    }
    for (const m of messages) {
      const msg = invitationMessage(m);
      console.log(`\n[dev e-mail] à ${m.to}\n${msg.subject}\n${msg.paragraphs.join("\n")}\n${m.url}\n`);
    }
    return failed;
  }
  const resend = new Resend(key);
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const payload = chunk.map((m) => {
      const msg = invitationMessage(m);
      const text = [...msg.paragraphs, msg.cta.url, msg.outro].join("\n\n");
      const html = `<div style="font-family:system-ui,sans-serif;color:#213E6D;background:#FBE9D8;padding:32px">
<div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:32px">
<p style="font-size:20px;font-weight:700;margin:0 0 16px">Okay Turtle</p>
${msg.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
<p style="margin:28px 0"><a href="${escapeHtml(msg.cta.url)}" style="background:#D25C46;color:#fff;font-weight:700;font-size:18px;text-decoration:none;padding:14px 24px;border-radius:999px">${escapeHtml(msg.cta.label)}</a></p>
<p style="font-size:13px;color:#555">${escapeHtml(msg.outro)}</p>
</div></div>`;
      return { from: FROM(), to: m.to, subject: msg.subject, text, html };
    });
    // Mode permissif : une adresse refusée n'empêche pas les autres de partir.
    // Chaque clé vient du jeton de l'invitation : un renvoi (nouveau jeton) n'est pas pris pour un doublon.
    const options = {
      batchValidation: "permissive" as const,
      idempotencyKey: `${chunk[0]?.reminderUntil ? "reminders" : "invitations"}/${createHash("sha256").update(chunk.map((m) => m.key).join(",")).digest("hex")}`,
    };
    try {
      // Une coupure réseau ne dit pas si les e-mails sont partis : une seconde tentative avec la même clé
      // ne les renvoie pas en double et donne la réponse.
      const send = () => resend.batch.send(payload, options);
      const { data, error } = await send().catch(() => send());
      if (error || !data) {
        for (const m of chunk) failed.add(m.key);
        continue;
      }
      for (const e of (data as { errors?: { index: number }[] }).errors ?? []) {
        const m = chunk[e.index];
        if (m) failed.add(m.key);
      }
    } catch {
      for (const m of chunk) failed.add(m.key);
    }
  }
  return failed;
}

const extendedCopy = {
  en: {
    subject: "{center} extended your access",
    body: "{center} gave you 30 more days of {tier} access on Okay Turtle. Your access now runs until {date}.",
    cta: "Keep practising",
  },
  fr: {
    subject: "{center} a prolongé ton accès",
    body: "{center} t'offre 30 jours de plus d'accès {tier} sur Okay Turtle. Ton accès court maintenant jusqu'au {date}.",
    cta: "Continuer à m'entraîner",
  },
} as const;

/** Prolongation par un centre : e-mail d'information, aucun geste demandé à l'élève (règle 28 de docs/21). */
export async function sendAccessExtendedEmail(to: string, locale: string, centerName: string, tier: "divemaster" | "instructor", endsAt: Date, url: string): Promise<void> {
  const fr = locale === "fr";
  const c = fr ? extendedCopy.fr : extendedCopy.en;
  const tierLabel = tier === "instructor" ? (fr ? "Moniteur" : "Instructor") : "Divemaster";
  const date = longDate(endsAt, locale);
  const put = (x: string) => fill(x, { center: centerName, tier: tierLabel, date });
  await sendNotice(to, { subject: put(c.subject), paragraphs: [put(c.body)], cta: { label: c.cta, url } });
}

const lotCopy = {
  en: {
    cancelledSubject: "Invitations cancelled at {center}",
    cancelled: {
      expiry: "A pack of access for {center} has expired. Your stock no longer covers every pending invitation, so the most recent ones were cancelled:",
      refund: "Unused access from a pack of {center} was refunded. Your stock no longer covers every pending invitation, so the most recent ones were cancelled:",
      dispute: "A payment for {center} is disputed: the pack's remaining access was withdrawn. Your stock no longer covers every pending invitation, so the most recent ones were cancelled:",
    },
    cancelledOutro: "You can invite these students again once you have access available.",
    refundFailedSubject: "Refund not possible for {center}",
    refundFailed: "The refund of {n} unused access for {center} could not be made by our payment provider. The access is back in your stock. Write to us if it happens again.",
    expiringSubject: "Access expiring soon at {center}",
    expiring: "{n} unused {tier} access of {center} expire on {date}. Invite your students before then: unused access is lost after that date.",
    cta: "Open my center space",
  },
  fr: {
    cancelledSubject: "Invitations annulées pour {center}",
    cancelled: {
      expiry: "Un lot d'accès de {center} a expiré. Ton stock ne couvre plus toutes les invitations en attente : les plus récentes ont été annulées :",
      refund: "Des accès inutilisés d'un lot de {center} ont été remboursés. Ton stock ne couvre plus toutes les invitations en attente : les plus récentes ont été annulées :",
      dispute: "Un paiement de {center} est contesté : les accès restants du lot ont été retirés. Ton stock ne couvre plus toutes les invitations en attente : les plus récentes ont été annulées :",
    },
    cancelledOutro: "Tu pourras inviter de nouveau ces élèves quand tu auras des accès disponibles.",
    refundFailedSubject: "Remboursement impossible pour {center}",
    refundFailed: "Le remboursement de {n} accès inutilisés de {center} n'a pas pu être fait par notre prestataire de paiement. Les accès sont revenus dans ton stock. Écris-nous si cela se reproduit.",
    expiringSubject: "Des accès de {center} expirent bientôt",
    expiring: "{n} accès {tier} inutilisés de {center} expirent le {date}. Invite tes élèves d'ici là : un accès inutilisé est perdu après cette date.",
    cta: "Ouvrir mon espace centre",
  },
} as const;

const lotCopyFor = (locale: string) => (locale === "fr" ? lotCopy.fr : lotCopy.en);

/** Invitations annulées parce que le stock ne les couvre plus (règles 4, 37 et 39). */
export async function sendInvitationsCancelledEmail(
  to: string, locale: string, centerName: string, reason: "expiry" | "refund" | "dispute", emails: string[], url: string,
): Promise<void> {
  const c = lotCopyFor(locale);
  await sendNotice(to, {
    subject: fill(c.cancelledSubject, { center: centerName }),
    paragraphs: [fill(c.cancelled[reason], { center: centerName }), emails.join(", "), c.cancelledOutro],
    cta: { label: c.cta, url },
  });
}

/** Remboursement refusé par Stripe : les unités sont revenues au stock (règle 35). */
export async function sendRefundFailedEmail(to: string, locale: string, centerName: string, units: number, url: string): Promise<void> {
  const c = lotCopyFor(locale);
  await sendNotice(to, {
    subject: fill(c.refundFailedSubject, { center: centerName }),
    paragraphs: [fill(c.refundFailed, { n: units, center: centerName })],
    cta: { label: c.cta, url },
  });
}

/** Lot qui expire dans 30 jours avec des unités restantes (règle 5). */
export async function sendLotExpiringEmail(
  to: string, locale: string, centerName: string, units: number, tier: "divemaster" | "instructor", expiresAt: Date, url: string, idempotencyKey: string,
): Promise<void> {
  const c = lotCopyFor(locale);
  const tierLabel = tier === "instructor" ? (locale === "fr" ? "Moniteur" : "Instructor") : "Divemaster";
  await sendNotice(
    to,
    {
      subject: fill(c.expiringSubject, { center: centerName }),
      paragraphs: [fill(c.expiring, { n: units, tier: tierLabel, center: centerName, date: longDate(expiresAt, locale) })],
      cta: { label: c.cta, url },
    },
    idempotencyKey,
  );
}

// ---------- Vie du compte : bienvenue, accès ouvert, accès terminé ----------

const lifecycleCopy = {
  en: {
    hello: "Hi,",
    helloName: "Hi {name},",
    welcome: {
      subject: "Welcome to Okay Turtle",
      p1: "Your account is ready. Welcome aboard!",
      p2: "You can start practising right away: {quota} questions are free, each with its correction and explanation. The free guide covers the theory if you want to review first.",
      p3: "There is no password to remember: to log in, enter your email address and we send you a link.",
      cta: "Start practising",
    },
    activated: {
      subject: "Your {tier} access is open. Good luck with your exam!",
      welcome: "Your account is ready. Welcome aboard!",
      open: "Your {tier} access is open until {date}.",
      openCenter: "{center} gives you {tier} access, open until {date}.",
      p2: "You now have the whole question bank, timed mock exams and the review of your mistakes.",
      p3: "One tip: a little every day beats one long session the night before. Take a mock exam as soon as you feel ready, to see where you stand.",
      p4: "Good luck with your exam. We are rooting for you!",
      waiver: "Confirmation of your order: when you paid, you asked for immediate access and acknowledged that you lose your right of withdrawal once access starts. The terms are at {terms}.",
      cta: "Start practising",
    },
    ended: {
      subject: "Your Okay Turtle access has ended",
      p1: "Your {tier} access has come to an end.",
      p2: "We hope your exam went well, and that Okay Turtle helped you get there. If it is done: congratulations, and enjoy your dives!",
      p3: "Your history and your results stay available in your account.",
      cta: "See my history",
    },
  },
  fr: {
    hello: "Bonjour,",
    helloName: "Bonjour {name},",
    welcome: {
      subject: "Bienvenue sur Okay Turtle",
      p1: "Ton compte est créé. Bienvenue à bord !",
      p2: "Tu peux t'entraîner tout de suite : {quota} questions sont gratuites, avec la correction et l'explication de chaque réponse. Le guide gratuit reprend la théorie si tu veux réviser avant.",
      p3: "Aucun mot de passe à retenir : pour te connecter, saisis ton adresse e-mail et nous t'envoyons un lien.",
      cta: "Commencer à m'entraîner",
    },
    activated: {
      subject: "Ton accès {tier} est ouvert. Bonne chance pour ton examen !",
      welcome: "Ton compte est créé. Bienvenue à bord !",
      open: "Ton accès {tier} est ouvert jusqu'au {date}.",
      openCenter: "{center} t'offre un accès {tier}, ouvert jusqu'au {date}.",
      p2: "Tu as maintenant toute la banque de questions, les examens blancs chronométrés et la revue de tes erreurs.",
      p3: "Un conseil : un peu chaque jour vaut mieux qu'une longue séance la veille. Fais un examen blanc dès que tu te sens prêt, pour voir où tu en es.",
      p4: "Bonne chance pour ton examen. On est avec toi !",
      waiver: "Confirmation de ta commande : au moment de payer, tu as demandé l'accès immédiat et reconnu perdre ton droit de rétractation dès le début de l'accès. Les conditions (en anglais) sont ici : {terms}.",
      cta: "M'entraîner",
    },
    ended: {
      subject: "Ton accès Okay Turtle est terminé",
      p1: "Ton accès {tier} est arrivé à son terme.",
      p2: "On espère que ton examen s'est bien passé, et qu'Okay Turtle t'a aidé à y arriver. Si c'est fait : bravo, et bonnes plongées !",
      p3: "Ton historique et tes résultats restent consultables dans ton compte.",
      cta: "Voir mon historique",
    },
  },
} as const;

/** Destinataire d'un e-mail de la vie du compte. Les autres langues n'ont pas encore de texte : l'anglais sert en attendant. */
export type LifecycleRecipient = { to: string; locale: string; firstName: string | null };

function lifecycle(r: LifecycleRecipient) {
  const c = r.locale === "fr" ? lifecycleCopy.fr : lifecycleCopy.en;
  const name = r.firstName?.trim();
  return { c, hello: name ? fill(c.helloName, { name }) : c.hello };
}
const tierName = (tier: "divemaster" | "instructor", locale: string) => (tier === "instructor" ? (locale === "fr" ? "Moniteur" : "Instructor") : "Divemaster");

/** Bienvenue, à la première confirmation du compte. S'ajoute à l'e-mail de connexion, ne le remplace pas. */
export async function sendWelcomeEmail(r: LifecycleRecipient, quota: number, url: string, idempotencyKey: string): Promise<void> {
  const { c, hello } = lifecycle(r);
  await sendNotice(r.to, { subject: c.welcome.subject, paragraphs: [hello, c.welcome.p1, fill(c.welcome.p2, { quota }), c.welcome.p3], cta: { label: c.welcome.cta, url } }, idempotencyKey);
}

/**
 * Accès ouvert : achat, accès offert par un centre ou par l'admin.
 * `newAccount` : le compte vient d'être créé par l'activation d'une invitation ; ce message tient aussi lieu de bienvenue.
 * `termsUrl` : donné pour un achat seulement. Le message confirme alors, sur un support durable, la demande d'accès
 * immédiat et la renonciation au droit de rétractation (section 5 des conditions).
 */
export async function sendAccessActivatedEmail(
  r: LifecycleRecipient,
  access: { tier: "divemaster" | "instructor"; endsAt: Date; centerName?: string | null; newAccount?: boolean; termsUrl?: string },
  url: string,
  idempotencyKey: string,
): Promise<void> {
  const { c, hello } = lifecycle(r);
  const a = c.activated;
  const values = { tier: tierName(access.tier, r.locale), date: longDate(access.endsAt, r.locale), center: access.centerName ?? "" };
  await sendNotice(
    r.to,
    {
      subject: fill(a.subject, values),
      paragraphs: [hello, ...(access.newAccount ? [a.welcome] : []), fill(access.centerName ? a.openCenter : a.open, values), a.p2, a.p3, a.p4, ...(access.termsUrl ? [fill(a.waiver, { terms: access.termsUrl })] : [])],
      cta: { label: a.cta, url },
    },
    idempotencyKey,
  );
}

/** Accès terminé, sans autre accès en cours. Message de service : aucune offre commerciale dedans. */
export async function sendAccessEndedEmail(r: LifecycleRecipient, tier: "divemaster" | "instructor", url: string, idempotencyKey: string): Promise<void> {
  const { c, hello } = lifecycle(r);
  await sendNotice(r.to, { subject: c.ended.subject, paragraphs: [hello, fill(c.ended.p1, { tier: tierName(tier, r.locale) }), c.ended.p2, c.ended.p3], cta: { label: c.ended.cta, url } }, idempotencyKey);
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
