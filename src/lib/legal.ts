import "server-only";
import { ACCESS_DAYS, legalIdentity } from "./config";
import { OFFERS } from "./offers";

export const LEGAL_DOCS = ["terms", "privacy", "imprint", "centers"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];
type Section = { h: string; p: string[] };
export type LegalPage = { title: string; draft: string; sections: Section[] };

// Textes rédigés à partir des décisions consignées dans docs/12-juridique.md.
// Ce sont des projets : ils n'ont pas été relus par un juriste. Les points non tranchés
// (droit applicable, durées de conservation) sont laissés en « à définir », jamais inventés.

const price = (cents: number) => `${cents / 100} €`;

export function getLegal(doc: LegalDoc, lang: string): LegalPage {
  const id = legalIdentity();
  const fr = lang === "fr";
  const missing = fr ? "[à compléter]" : "[to be completed]";
  const company = id.company || missing;
  const email = id.email || missing;
  const dm = price(OFFERS.divemaster.amountCents);
  const inst = price(OFFERS.instructor.amountCents);
  const draft = fr
    ? "Projet de texte, pas encore relu par un juriste. Il peut changer avant l'ouverture des ventes."
    : "Draft text, not yet reviewed by a lawyer. It may change before sales open.";

  if (doc === "centers") {
    // Conditions des centres de plongée (vente entre professionnels), d'après docs/21-offre-centres.md.
    return {
      title: fr ? "Conditions des centres de plongée" : "Dive center terms",
      draft,
      sections: [
        {
          h: fr ? "Objet" : "Purpose",
          p: [
            fr
              ? `Ces conditions s'appliquent aux centres de plongée qui achètent des accès Okay Turtle pour leurs élèves, auprès de ${company}. Elles concernent une vente entre professionnels.`
              : `These terms apply to dive centers that buy Okay Turtle access for their students from ${company}. They govern a sale between businesses.`,
          ],
        },
        {
          h: fr ? "Espace centre" : "Center space",
          p: fr
            ? [
                "L'espace centre est rattaché au compte de son gérant. Il est ouvert après vérification du centre par Okay Turtle, qui peut refuser une demande.",
                "Okay Turtle peut suspendre un espace centre en cas d'usage contraire à ces conditions. Les accès déjà ouverts aux élèves restent valables.",
              ]
            : [
                "The center space belongs to its manager's account. It opens once Okay Turtle has checked the center, and Okay Turtle may refuse a request.",
                "Okay Turtle may suspend a center space that is used against these terms. Access already given to students stays valid.",
              ],
        },
        {
          h: fr ? "Accès et lots" : "Access passes and packs",
          p: fr
            ? [
                `Une unité donne ${ACCESS_DAYS} jours d'accès à un élève. Les unités s'achètent par lots, à un prix hors taxe dégressif affiché avant le paiement.`,
                "Une unité n'est utilisée que lorsque l'élève active son accès. Les unités non utilisées expirent 12 mois après le paiement.",
                "Les unités sont réservées aux élèves du centre. Il est interdit de les revendre.",
              ]
            : [
                `One unit gives a student ${ACCESS_DAYS} days of access. Units are sold in packs, at a tax-exclusive price per unit that falls with the pack size and is shown before payment.`,
                "A unit is only used when the student activates their access. Unused units expire 12 months after payment.",
                "Units are for the center's own students. Reselling them is forbidden.",
              ],
        },
        {
          h: fr ? "Remboursement" : "Refunds",
          p: [
            fr
              ? "Pendant 14 jours après le paiement, le centre peut demander le remboursement des unités d'un lot qui n'ont jamais été utilisées, au prix payé par unité. Les unités utilisées ne sont pas remboursées."
              : "For 14 days after payment, the center may ask for a refund of the units of a pack that were never used, at the price paid per unit. Used units are not refunded.",
          ],
        },
        {
          h: fr ? "Données des élèves" : "Students' data",
          p: [
            fr
              ? "Le centre ne voit la progression d'un élève que si celui-ci l'accepte, et plus du tout dès qu'il retire son accord. Le centre n'utilise les adresses de ses élèves que pour les inviter."
              : "The center only sees a student's progress if the student agrees, and no longer once they withdraw their consent. The center only uses its students' addresses to invite them.",
          ],
        },
        {
          h: fr ? "Droit applicable" : "Governing law",
          p: [fr ? "À définir avant l'ouverture des ventes." : "To be defined before sales open."],
        },
        { h: "Contact", p: [email] },
      ],
    };
  }

  if (doc === "imprint") {
    return {
      title: fr ? "Mentions légales" : "Legal notice",
      draft,
      sections: [
        {
          h: fr ? "Éditeur" : "Publisher",
          p: [
            company,
            `${fr ? "Adresse" : "Address"} : ${id.address || missing}`,
            `${fr ? "Immatriculation" : "Registration"} : ${id.registration || missing}`,
            `${fr ? "Numéro de TVA" : "VAT number"} : ${id.vat || missing}`,
            `${fr ? "Contact" : "Contact"} : ${email}`,
          ],
        },
        {
          h: fr ? "Indépendance" : "Independence",
          p: [
            fr
              ? "Okay Turtle est un outil d'entraînement indépendant. Les noms de fédérations sont cités uniquement pour indiquer l'examen préparé. Okay Turtle n'est ni affilié à ces fédérations, ni approuvé par elles."
              : "Okay Turtle is an independent training tool. Agency names are used only to identify the exam being prepared. Okay Turtle is not affiliated with, endorsed or approved by these agencies.",
          ],
        },
      ],
    };
  }

  if (doc === "privacy") {
    return {
      title: fr ? "Confidentialité" : "Privacy",
      draft,
      sections: [
        { h: fr ? "Responsable du traitement" : "Data controller", p: [`${company}. ${fr ? "Contact" : "Contact"} : ${email}`] },
        {
          h: fr ? "Données collectées" : "Data we collect",
          p: fr
            ? [
                "Ton adresse e-mail, ta langue, ta fédération et ton niveau, tes réponses et tes scores, ton historique d'achat et des journaux techniques (dont l'adresse IP, pour limiter les abus).",
                "Si tu choisis de les donner : ton prénom, ta tranche d'âge, ton pays, le mois prévu de ton examen, ton centre de formation, ton nombre de plongées, ton objectif et la façon dont tu nous as connus. Ces informations sont facultatives. Elles servent à adapter le service et à comprendre qui l'utilise.",
                "Nous ne t'envoyons des e-mails commerciaux que si tu as coché la case prévue. Tu peux retirer ton accord à tout moment depuis la page Compte.",
                "Nous ne collectons ni mot de passe (connexion par lien envoyé par e-mail), ni données de carte bancaire (traitées par Stripe).",
                "Si un centre de plongée t'invite : il nous donne ton adresse e-mail pour t'envoyer l'invitation, avant même que tu aies un compte. Si tu n'actives pas l'invitation, cette adresse ne sert à rien d'autre.",
                "Si tu acceptes de partager ta progression avec un centre qui t'a offert un accès : ce centre voit tes scores par thème et tes examens blancs, rien d'autre. Tu peux arrêter ce partage à tout moment depuis la page Compte.",
              ]
            : [
                "Your email address, your language, your agency and level, your answers and scores, your purchase history and technical logs (including IP address, to limit abuse).",
                "If you choose to give them: your first name, age range, country, planned exam month, dive center, number of dives, goal and how you heard about us. This information is optional. It is used to adapt the service and to understand who uses it.",
                "We only send you marketing emails if you ticked the box for it. You can withdraw your consent at any time from the Account page.",
                "We collect no password (login uses a link sent by email) and no card data (handled by Stripe).",
                "If a dive center invites you: it gives us your email address so we can send the invitation, before you even have an account. If you do not activate the invitation, that address is used for nothing else.",
                "If you agree to share your progress with a center that offered you access: that center sees your scores by topic and your mock exams, nothing else. You can stop sharing at any time from the Account page.",
              ],
        },
        {
          h: fr ? "Pourquoi" : "Why",
          p: [
            fr
              ? "Pour te donner accès au service, suivre ta progression, traiter ton paiement et protéger le service contre la fraude."
              : "To give you access to the service, track your progress, process your payment and protect the service against fraud.",
          ],
        },
        {
          h: fr ? "Sous-traitants" : "Processors",
          p: [
            fr
              ? "Stripe (paiement), Resend (envoi des e-mails : liens de connexion, invitations des centres et messages liés à ton accès), l'hébergeur du serveur et le prestataire de sauvegarde."
              : "Stripe (payment), Resend (emails: login links, dive center invitations and messages about your access), the server hosting provider and the backup storage provider.",
          ],
        },
        {
          h: fr ? "Cookies" : "Cookies",
          p: [
            fr
              ? "Uniquement des cookies strictement nécessaires : celui qui garde ta session ouverte, et deux cookies d'une heure au plus qui retiennent, le temps de te connecter, le niveau que tu viens de choisir et la page où te ramener. Aucun cookie publicitaire ni de mesure d'audience."
              : "Strictly necessary cookies only: the one that keeps you logged in, and two cookies lasting at most one hour that remember, while you log in, the level you just chose and the page to bring you back to. No advertising or analytics cookies.",
          ],
        },
        {
          h: fr ? "Conservation" : "Retention",
          p: [
            fr
              ? "Durées de conservation : à définir avant l'ouverture des ventes. Si tu supprimes ton compte, ton adresse et ton accès sont effacés ; tes réponses sont gardées sous forme anonyme pour les statistiques des questions, et les factures le temps exigé par la loi."
              : "Retention periods: to be defined before sales open. If you delete your account, your address and access are erased; your answers are kept in anonymous form for question statistics, and invoices for as long as the law requires.",
          ],
        },
        {
          h: fr ? "Tes droits" : "Your rights",
          p: [
            fr
              ? `Tu peux télécharger une copie de tes données et supprimer ton compte depuis la page Compte. Pour corriger tes données ou t'opposer à un traitement, écris à ${email}. Tu peux aussi saisir l'autorité bulgare de protection des données ou celle de ton pays.`
              : `You can download a copy of your data and delete your account from the Account page. To correct your data or to object to processing, write to ${email}. You may also complain to the Bulgarian data protection authority or the one in your country.`,
          ],
        },
      ],
    };
  }

  return {
    title: fr ? "Conditions générales" : "Terms",
    draft,
    sections: [
      {
        h: fr ? "Le service" : "The service",
        p: fr
          ? [
              `Okay Turtle est édité par ${company}. C'est un outil d'entraînement aux examens théoriques de plongée professionnelle.`,
              "Il ne remplace ni ta formation, ni ton formateur, ni les documents officiels de ta fédération, et ne garantit pas la réussite à un examen. En cas de différence, les documents officiels de ta fédération priment toujours.",
            ]
          : [
              `Okay Turtle is published by ${company}. It is a practice tool for professional diving theory exams.`,
              "It does not replace your course, your instructor or your agency's official materials, and does not guarantee that you will pass an exam. If anything differs, your agency's official materials always prevail.",
            ],
      },
      {
        h: fr ? "Compte" : "Account",
        p: [
          fr
            ? "Un compte est personnel. Il ne peut être utilisé que sur un appareil à la fois. Le compte gratuit donne accès à un nombre limité de questions."
            : "An account is personal. It can be used on one device at a time. The free account gives access to a limited number of questions.",
        ],
      },
      {
        h: fr ? "Prix et accès" : "Price and access",
        p: fr
          ? [
              `Palier Divemaster : ${dm}. Palier moniteur : ${inst}, palier Divemaster inclus. Chaque paiement est unique et ouvre ${ACCESS_DAYS} jours d'accès. Il n'y a ni abonnement ni renouvellement automatique.`,
              "Le paiement est traité par Stripe. L'accès est ouvert dès la confirmation du paiement.",
            ]
          : [
              `Divemaster tier: ${dm}. Instructor tier: ${inst}, Divemaster tier included. Each payment is one-off and opens ${ACCESS_DAYS} days of access. There is no subscription and no automatic renewal.`,
              "Payment is handled by Stripe. Access opens as soon as the payment is confirmed.",
            ],
      },
      {
        h: fr ? "Rétractation et remboursement" : "Withdrawal and refunds",
        p: [
          fr
            ? "Avant de payer, tu demandes l'accès immédiat au contenu numérique et tu reconnais perdre ton droit de rétractation dès le début de l'accès. Il n'y a pas de remboursement."
            : "Before paying, you ask for immediate access to the digital content and acknowledge that you lose your right of withdrawal once access starts. There are no refunds.",
        ],
      },
      {
        h: fr ? "Contenu et traductions" : "Content and translations",
        p: fr
          ? [
              "Les questions sont rédigées pour Okay Turtle. Il est interdit de les copier, de les extraire en masse ou de les republier. Un usage anormal peut entraîner la suspension du compte.",
              "Les questions sont rédigées en anglais, puis traduites automatiquement. En cas de doute sur une traduction, la version anglaise fait foi. Tu peux signaler une erreur depuis chaque question.",
            ]
          : [
              "Questions are written for Okay Turtle. Copying them, extracting them in bulk or republishing them is forbidden. Abnormal use may lead to account suspension.",
              "Questions are written in English, then machine translated. If a translation is unclear, the English version prevails. You can report an error from any question.",
            ],
      },
      {
        h: fr ? "Droit applicable" : "Governing law",
        p: [fr ? "À définir avant l'ouverture des ventes." : "To be defined before sales open."],
      },
      { h: "Contact", p: [email] },
    ],
  };
}
