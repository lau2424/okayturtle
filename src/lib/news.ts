// Nouveautés et feuille de route, affichées sur /news.
// Sans « server-only », pour être testé directement (tests/unit.test.ts).
// Pour annoncer une nouveauté : ajouter une entrée en tête de STEPS, dans les deux langues.

export type StepText = { title: string; items: string[] };
/** Étape du projet, de la plus récente à la plus ancienne. Sans date : seul l'ordre est indiqué. */
export type Step = { fr: StepText; en: StepText };
export type UpcomingText = { title: string; text: string };
/** Fonction prévue, sans date : aucun délai n'est promis. */
export type Upcoming = { fr: UpcomingText; en: UpcomingText };

export const STEPS: Step[] = [
  {
    fr: {
      title: "Exemples de questions, pages par niveau et guide étoffé",
      items: [
        "**Dix questions d'exemple** corrigées et expliquées, visibles sans compte.",
        "**Une page par fédération et par niveau**, avec le format de l'examen blanc et les domaines révisés.",
        "**Quatre nouveaux articles dans le guide** : accident de décompression, tables et ordinateurs, exercices sur la loi de Boyle-Mariotte, consommation d'air.",
        "**Questions fréquentes** sur la page d'accueil.",
      ],
    },
    en: {
      title: "Sample questions, a page per level and a bigger guide",
      items: [
        "**Ten sample questions** with explained answers, readable without an account.",
        "**A page for each agency and level**, with the mock exam format and the domains covered.",
        "**Four new guide articles**: decompression sickness, tables and computers, Boyle's law exercises, air consumption.",
        "**Frequently asked questions** on the home page.",
      ],
    },
  },
  {
    fr: {
      title: "Mise en ligne sur okayturtle.com",
      items: [
        "**Le site est ouvert**, en français et en anglais.",
        "**E-mails de bienvenue**, d'ouverture et de fin d'accès.",
        "**Textes légaux** et gestion des données personnelles : export et suppression du compte.",
      ],
    },
    en: {
      title: "Live on okayturtle.com",
      items: [
        "**The site is open**, in English and French.",
        "**Welcome emails**, plus emails when access starts and ends.",
        "**Legal texts** and personal data controls: account export and deletion.",
      ],
    },
  },
  {
    fr: {
      title: "Audits et tests avant l'ouverture",
      items: [
        "**Deux audits** du code et de la sécurité, suivis de corrections.",
        "**Cas limites testés** : accès qui expire en pleine séance, double paiement, deux onglets ouverts, perte de réseau.",
        "**Parcours complets vérifiés au navigateur**, côté élève et côté centre.",
      ],
    },
    en: {
      title: "Audits and tests before opening",
      items: [
        "**Two audits** of the code and its security, each followed by fixes.",
        "**Edge cases tested**: access expiring mid-session, double payment, two open tabs, loss of network.",
        "**Full journeys checked in a browser**, for students and for centers.",
      ],
    },
  },
  {
    fr: {
      title: "Le guide gratuit",
      items: [
        "**Dix articles** sur la théorie de plongée pro : méthode de révision, fédérations, physique, physiologie, nitrox, calculs, jour de l'examen.",
        "**En accès libre**, sans compte, en français et en anglais.",
      ],
    },
    en: {
      title: "The free guide",
      items: [
        "**Ten articles** on pro diving theory: study method, agencies, physics, physiology, nitrox, calculations, exam day.",
        "**Free to read**, no account needed, in English and French.",
      ],
    },
  },
  {
    fr: {
      title: "L'espace pour les centres de plongée",
      items: [
        "**Achat d'accès par lots** pour les élèves d'un centre.",
        "**Invitations par e-mail** et activation par l'élève.",
        "**Suivi de la progression** de l'élève, partagé avec son centre s'il l'accepte.",
      ],
    },
    en: {
      title: "A space for dive centers",
      items: [
        "**Access passes bought in packs** for a center's students.",
        "**Email invitations**, activated by the student.",
        "**Progress tracking**, shared with the center if the student agrees.",
      ],
    },
  },
  {
    fr: {
      title: "Un tableau de bord repensé",
      items: [
        "**Reprise de séance** et choix du type de séance depuis le tableau de bord.",
        "**Révision rapide** : 6 questions sur un thème, en un clic.",
        "**Familles de questions** : jamais deux formulations de la même question dans une séance.",
      ],
    },
    en: {
      title: "A redesigned dashboard",
      items: [
        "**Resume a session** and pick the session type from the dashboard.",
        "**Quick revision**: 6 questions on one topic, in one click.",
        "**Question families**: never two wordings of the same question in one session.",
      ],
    },
  },
  {
    fr: {
      title: "Quatorze fédérations, théorie et standards",
      items: [
        "**Quatorze fédérations**, chacune avec les vrais noms de ses niveaux Divemaster et moniteur.",
        "**Théorie commune** séparée des **standards** propres à chaque fédération.",
        "**Unités métriques ou impériales**, au choix.",
      ],
    },
    en: {
      title: "Fourteen agencies, theory and standards",
      items: [
        "**Fourteen agencies**, each with the real names of its Divemaster and instructor levels.",
        "**Common theory** kept separate from each agency's **standards**.",
        "**Metric or imperial units**, your choice.",
      ],
    },
  },
  {
    fr: {
      title: "Les fondations",
      items: [
        "**Séances d'entraînement** de 20 ou 30 questions, corrigées une par une, avec une explication à chaque réponse.",
        "**Examens blancs chronométrés**, avec un score par domaine et une jauge de préparation.",
        "**Revue des erreurs**, historique et statistiques.",
        "**Connexion par lien envoyé par e-mail**, sans mot de passe, et paiement unique sans abonnement.",
      ],
    },
    en: {
      title: "The foundations",
      items: [
        "**Practice sessions** of 20 or 30 questions, marked one by one, with an explanation for every answer.",
        "**Timed mock exams**, with a score by domain and a readiness gauge.",
        "**Mistake review**, history and statistics.",
        "**Sign-in by emailed link**, no password, and a single payment with no subscription.",
      ],
    },
  },
];

export const UPCOMING: Upcoming[] = [
  {
    fr: { title: "De nouvelles langues", text: "Espagnol, allemand, italien, portugais, néerlandais, japonais, chinois, coréen et arabe." },
    en: { title: "More languages", text: "Spanish, German, Italian, Portuguese, Dutch, Japanese, Chinese, Korean and Arabic." },
  },
  {
    fr: { title: "Les standards de davantage de fédérations", text: "Des questions sur les standards, en plus de la théorie, pour les fédérations qui n'en ont pas encore." },
    en: { title: "Standards for more agencies", text: "Questions on standards, on top of the theory, for the agencies that do not have them yet." },
  },
  {
    fr: { title: "De nouveaux articles dans le guide", text: "D'autres sujets de théorie et d'autres exercices corrigés, toujours en accès libre." },
    en: { title: "New guide articles", text: "More theory topics and more worked exercises, still free to read." },
  },
];
