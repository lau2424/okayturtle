import {
  boolean,
  check,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Règle : `id` ne sort jamais du serveur. Seul `publicId` est exposé.

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

// ---------- Référentiel ----------

export const federations = pgTable("federations", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  scope: text("scope").notNull(),
  defaultUnits: text("default_units").notNull().default("metric"),
  active: boolean("active").notNull().default(true),
});

export const levels = pgTable("levels", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  federationId: integer("federation_id").notNull().references(() => federations.id),
  name: text("name").notNull(),
  tier: text("tier").notNull(), // 'divemaster' | 'instructor'
  active: boolean("active").notNull().default(true),
});

export const domains = pgTable("domains", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  safety: boolean("safety").notNull().default(false),
  position: integer("position").notNull().default(0),
});

export const examFormats = pgTable("exam_formats", {
  id: serial("id").primaryKey(),
  levelId: integer("level_id").notNull().unique().references(() => levels.id),
  durationMinutes: integer("duration_minutes").notNull(),
  passPercent: integer("pass_percent").notNull(),
  source: text("source").notNull().default(""),
  // true tant que les valeurs ne viennent pas d'un document fourni par le porteur du projet
  isDemo: boolean("is_demo").notNull().default(true),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const examFormatDomains = pgTable(
  "exam_format_domains",
  {
    formatId: integer("format_id").notNull().references(() => examFormats.id, { onDelete: "cascade" }),
    domainId: integer("domain_id").notNull().references(() => domains.id),
    questionCount: integer("question_count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.formatId, t.domainId] })],
);

// ---------- Banque de questions ----------

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  domainId: integer("domain_id").notNull().references(() => domains.id),
  difficulty: integer("difficulty").notNull().default(1),
  safety: boolean("safety").notNull().default(false),
  isCalc: boolean("is_calc").notNull().default(false),
  status: text("status").notNull().default("draft"), // draft | reviewed | validated | retired
  version: integer("version").notNull().default(1),
  sourceRef: text("source_ref").notNull().default(""), // jamais envoyé au client
  isMock: boolean("is_mock").notNull().default(false),
  // Clé stable du fichier d'import : empêche d'importer deux fois la même question.
  importKey: text("import_key").unique(),
  // Famille : les questions qui testent la même connaissance sous des formulations différentes portent la même valeur.
  // Une séance ne sert jamais deux questions de la même famille. Vide : la question est seule dans sa famille.
  family: text("family"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const questionVariants = pgTable("question_variants", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  units: text("units").notNull().default("any"), // any | metric | imperial
});

export const questionTexts = pgTable(
  "question_texts",
  {
    variantId: integer("variant_id").notNull().references(() => questionVariants.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    stem: text("stem").notNull(),
    explanation: text("explanation").notNull(),
    status: text("status").notNull().default("published"), // draft | checked | published | flagged
  },
  (t) => [primaryKey({ columns: [t.variantId, t.locale] })],
);

export const choices = pgTable("choices", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  variantId: integer("variant_id").notNull().references(() => questionVariants.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  correct: boolean("correct").notNull().default(false),
});

export const choiceTexts = pgTable(
  "choice_texts",
  {
    choiceId: integer("choice_id").notNull().references(() => choices.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    text: text("text").notNull(),
  },
  (t) => [primaryKey({ columns: [t.choiceId, t.locale] })],
);

export const questionScopes = pgTable(
  "question_scopes",
  {
    questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
    levelId: integer("level_id").notNull().references(() => levels.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.levelId] })],
);

// ---------- Utilisateurs et accès ----------

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  email: text("email").notNull().unique(),
  // Adresse sans alias (« +xxx », points Gmail) : sert au quota gratuit partagé entre alias.
  emailCanonical: text("email_canonical").notNull().default(""),
  // Renseigné à la première connexion réussie. Un compte jamais confirmé est purgé.
  verifiedAt: ts("verified_at"),
  locale: text("locale").notNull().default("en"),
  units: text("units").notNull().default("metric"),
  // true quand l'utilisateur a choisi lui-même ses unités : la fédération ne les change plus.
  unitsSet: boolean("units_set").notNull().default(false),
  levelId: integer("level_id").references(() => levels.id),
  // Profil facultatif, saisi sur l'écran de bienvenue ou la page Compte.
  firstName: text("first_name"),
  ageRange: text("age_range"),
  country: text("country"), // code ISO 3166-1
  examMonth: text("exam_month"), // AAAA-MM
  trainingCenter: text("training_center"),
  referral: text("referral"),
  diveCount: text("dive_count"),
  goal: text("goal"),
  // Date de l'accord pour les e-mails commerciaux. null = pas d'accord : ne jamais écrire à cette adresse.
  marketingOptInAt: ts("marketing_opt_in_at"),
  // Renseigné quand l'écran de bienvenue a été rempli ou passé : il n'est proposé qu'une fois.
  profileAskedAt: ts("profile_asked_at"),
  role: text("role").notNull().default("candidate"), // candidate | admin
  blocked: boolean("blocked").notNull().default(false),
  // Dernière ouverture de session : sert à supprimer les comptes inactifs (voir eraseInactiveAccounts).
  lastLoginAt: ts("last_login_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const magicTokens = pgTable("magic_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  userId: integer("user_id").notNull().references(() => users.id),
  tier: text("tier").notNull(),
  kind: text("kind").notNull(), // purchase | extension
  amountCents: integer("amount_cents"),
  currency: text("currency"),
  stripeSessionId: text("stripe_session_id").unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  status: text("status").notNull().default("pending"), // pending | paid | failed | refunded | disputed
  createdAt: ts("created_at").notNull().defaultNow(),
  paidAt: ts("paid_at"),
});

export const entitlements = pgTable("entitlements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tier: text("tier").notNull(),
  // Origine du droit : achat du candidat, unité d'un centre, ou accès offert à la main par l'admin.
  source: text("source").notNull().default("purchase"), // purchase | center | admin
  startsAt: ts("starts_at").notNull(),
  endsAt: ts("ends_at").notNull(),
  // unique : une commande ne peut ouvrir qu'un seul droit (idempotence)
  orderId: integer("order_id").unique().references(() => orders.id),
  // Droit ouvert par une unité d'un centre : le lot débité, et l'invitation (unique : une activation, un droit).
  centerOrderId: integer("center_order_id").references(() => centerOrders.id),
  centerInvitationId: integer("center_invitation_id").unique().references(() => centerInvitations.id),
  // E-mail de fin d'accès : date d'envoi, ou date à laquelle le droit a été écarté (accès encore en cours ailleurs,
  // fin trop ancienne). Vide : la tâche de l'heure doit encore le regarder.
  endedEmailSentAt: ts("ended_email_sent_at"),
});

// ---------- Centres de plongée (docs/21-offre-centres.md) ----------

// Un espace centre est rattaché au compte ordinaire de son gérant : pas de rôle à part.
export const diveCenters = pgTable("dive_centers", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  // Un seul centre par compte. Pas de suppression en cascade : un gérant ne supprime pas son compte
  // tant que son centre est ouvert, et la purge ne touche que des comptes jamais confirmés.
  managerUserId: integer("manager_user_id").notNull().unique().references(() => users.id),
  name: text("name").notNull(),
  country: text("country").notNull(), // code ISO 3166-1
  vatNumber: text("vat_number"),
  website: text("website"),
  // Langue par défaut des e-mails envoyés aux élèves.
  emailLocale: text("email_locale").notNull().default("en"),
  status: text("status").notNull().default("pending"), // pending | approved | refused | suspended | closed
  reviewNote: text("review_note"), // motif d'un refus ou d'une suspension, montré au gérant
  reviewedAt: ts("reviewed_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

// Un lot d'unités acheté par un centre. Créé avant la redirection vers Stripe, crédité par le webhook seulement.
export const centerOrders = pgTable(
  "center_orders",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").notNull().unique(),
    centerId: integer("center_id").notNull().references(() => diveCenters.id),
    tier: text("tier").notNull(), // divemaster | instructor
    packSize: integer("pack_size").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(), // hors taxe, fixé par le serveur à la création
    // Montant réellement payé (taxe comprise), connu au paiement.
    amountCents: integer("amount_cents"),
    currency: text("currency"),
    stripeSessionId: text("stripe_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    stripeInvoiceId: text("stripe_invoice_id"),
    status: text("status").notNull().default("pending"), // pending | paid | failed | disputed
    paidAt: ts("paid_at"),
    expiresAt: ts("expires_at"), // paiement + 12 mois
    unitsUsed: integer("units_used").notNull().default(0),
    unitsRefunding: integer("units_refunding").notNull().default(0),
    unitsRefunded: integer("units_refunded").notNull().default(0),
    amountRefundedCents: integer("amount_refunded_cents").notNull().default(0),
    // Date Stripe du dernier remboursement échoué : un « charge.refunded » émis avant elle et livré en retard est ignoré.
    refundFailedAt: ts("refund_failed_at"),
    expiryAlertSentAt: ts("expiry_alert_sent_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    // Garde-fou en base : on ne consomme jamais plus d'unités que le lot n'en contient.
    check("center_orders_units_check", sql`${t.unitsUsed} >= 0 and ${t.unitsRefunding} >= 0 and ${t.unitsRefunded} >= 0 and ${t.unitsUsed} + ${t.unitsRefunding} + ${t.unitsRefunded} <= ${t.packSize}`),
    index("center_orders_center_idx").on(t.centerId),
  ],
);

// Journal des mouvements d'unités. La somme des quantités d'un lot doit égaler ses unités restantes.
export const centerUnitMovements = pgTable(
  "center_unit_movements",
  {
    id: serial("id").primaryKey(),
    centerId: integer("center_id").notNull().references(() => diveCenters.id),
    orderId: integer("order_id").references(() => centerOrders.id),
    // credit | activation | extension | refund_requested | refund_confirmed | refund_cancelled | expiry | gift | dispute | dispute_won | closure
    kind: text("kind").notNull(),
    invitationId: integer("invitation_id").references(() => centerInvitations.id),
    quantity: integer("quantity").notNull(), // signée : + crédit, - débit
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    actorUserId: integer("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("center_unit_movements_center_idx").on(t.centerId)],
);

// Invitation envoyée par un centre à un élève. Le jeton n'est stocké que haché.
// Une invitation « pending » dont la date est passée est expirée : l'état se lit aussi sur la date (règle 6 de docs/21).
export const centerInvitations = pgTable(
  "center_invitations",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").notNull().unique(),
    centerId: integer("center_id").notNull().references(() => diveCenters.id),
    email: text("email").notNull(), // masquée si l'élève supprime son compte
    emailCanonical: text("email_canonical").notNull(),
    tier: text("tier").notNull(), // divemaster | instructor
    levelId: integer("level_id").references(() => levels.id), // niveau prérempli par le centre, facultatif
    locale: text("locale").notNull(), // langue de l'e-mail
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: ts("expires_at").notNull(),
    status: text("status").notNull().default("pending"), // pending | activated | cancelled | failed
    sentAt: ts("sent_at").notNull().defaultNow(),
    reminderSentAt: ts("reminder_sent_at"),
    // Jeton du lien envoyé dans le rappel : le lien du premier e-mail reste valable lui aussi. Effacé par un renvoi.
    reminderTokenHash: text("reminder_token_hash").unique(),
    activatedAt: ts("activated_at"),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    orderId: integer("order_id").references(() => centerOrders.id), // lot débité à l'activation
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("center_invitations_center_idx").on(t.centerId), index("center_invitations_email_idx").on(t.emailCanonical)],
);

// Lien entre un centre et un élève qui a activé une de ses invitations, avec l'accord de partage de progression.
export const centerStudents = pgTable(
  "center_students",
  {
    centerId: integer("center_id").notNull().references(() => diveCenters.id),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    shareConsentAt: ts("share_consent_at"), // null : pas d'accord
    shareRevokedAt: ts("share_revoked_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.centerId, t.userId] })],
);

export const stripeEvents = pgTable("stripe_events", {
  eventId: text("event_id").primaryKey(),
  type: text("type").notNull(),
  processedAt: ts("processed_at").notNull().defaultNow(),
});

// ---------- Activité ----------

export const attempts = pgTable(
  "attempts",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").notNull().unique(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    levelId: integer("level_id").notNull().references(() => levels.id),
    kind: text("kind").notNull(), // practice | mistakes | exam
    domainId: integer("domain_id").references(() => domains.id),
    locale: text("locale").notNull(),
    units: text("units").notNull(),
    size: integer("size").notNull(),
    passPercent: integer("pass_percent"),
    startedAt: ts("started_at").notNull().defaultNow(),
    deadlineAt: ts("deadline_at"),
    finishedAt: ts("finished_at"),
    correctCount: integer("correct_count"),
  },
  (t) => [index("attempts_user_idx").on(t.userId, t.startedAt)],
);

export const attemptQuestions = pgTable(
  "attempt_questions",
  {
    id: serial("id").primaryKey(),
    attemptId: integer("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    questionId: integer("question_id").notNull().references(() => questions.id),
    variantId: integer("variant_id").notNull().references(() => questionVariants.id),
    choiceOrder: integer("choice_order").array().notNull(),
    answerChoiceId: integer("answer_choice_id"),
    isCorrect: boolean("is_correct"),
    answeredAt: ts("answered_at"),
  },
  (t) => [uniqueIndex("attempt_questions_pos").on(t.attemptId, t.position)],
);

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  publicId: text("public_id").notNull().unique(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  // Variante servie au candidat : permet d'appliquer une correction de traduction au bon texte.
  variantId: integer("variant_id").references(() => questionVariants.id, { onDelete: "set null" }),
  locale: text("locale").notNull(),
  kind: text("kind").notNull(), // content | translation
  comment: text("comment").notNull().default(""),
  proposedText: text("proposed_text").notNull().default(""),
  status: text("status").notNull().default("open"), // open | accepted | rejected
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id"),
  action: text("action").notNull(),
  target: text("target").notNull().default(""),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: ts("window_start").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
