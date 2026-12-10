import "server-only";
import { ACCESS_DAYS, MAGIC_LINK_MINUTES, SESSION_DAYS, legalIdentity } from "./config";
import { OFFERS } from "./offers";
import { INACTIVE_ACCOUNT_YEARS } from "./dal/account-erasure";

export const LEGAL_DOCS = ["terms", "privacy", "imprint", "centers"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];
type Section = { h: string; p: string[] };
export type LegalPage = { title: string; updated: string; draft: string; sections: Section[] };

// Textes légaux, en anglais uniquement quelle que soit la langue de l'interface (décision du 2026-12-10).
// Ils décrivent ce que le site fait réellement : toute durée ou tout prestataire cité ici doit rester
// aligné sur le code (maintenance.ts, account-erasure.ts, config.ts) et sur les contrats en place.
// Ils n'ont pas été relus par un juriste tant que LEGAL_REVIEWED ne vaut pas 1.

const UPDATED = "Last updated: 10 December 2026";
const DRAFT = "Draft text, not yet reviewed by a lawyer. It may change before sales open.";
const price = (cents: number) => `€${cents / 100}`;

export function getLegal(doc: LegalDoc): LegalPage {
  const id = legalIdentity();
  const missing = "[to be completed]";
  const company = id.company || missing;
  const address = id.address || missing;
  const registration = id.registration || missing;
  const vat = id.vat || missing;
  const email = id.email || missing;
  const dm = price(OFFERS.divemaster.amountCents);
  const inst = price(OFFERS.instructor.amountCents);
  const page = (title: string, sections: Section[]): LegalPage => ({ title, updated: UPDATED, draft: DRAFT, sections });

  if (doc === "centers") return page("Dive Center Terms", centerTerms({ company, email }));
  if (doc === "imprint") return page("Legal Notice", imprint({ company, address, registration, vat, email }));
  if (doc === "privacy") return page("Privacy Policy", privacy({ company, address, email }));
  return page("Terms and Conditions", terms({ company, address, registration, vat, email, dm, inst }));
}

type Identity = { company: string; address: string; registration: string; vat: string; email: string };

function terms({ company, address, registration, vat, email, dm, inst }: Identity & { dm: string; inst: string }): Section[] {
  return [
    {
      h: "1. Who we are and what these terms cover",
      p: [
        `Okay Turtle (the "Service") is operated by ${company}, ${address}, registration number ${registration}, VAT number ${vat} ("we", "us"). You can reach us at ${email}.`,
        "These Terms and Conditions (the \"Terms\") are the contract between you and us for any use of the Service, whether free or paid. By creating an account, using the Service or making a purchase, you accept them. If you do not accept them, do not use the Service.",
        "Dive centers that buy access for their students are also bound by the Dive Center Terms. Our Privacy Policy explains how we handle personal data.",
        "These Terms are written in English only. The interface of the Service may be shown in other languages for convenience, but the English text of these Terms is the only binding version.",
      ],
    },
    {
      h: "2. The Service",
      p: [
        "Okay Turtle is an online practice tool for the theory exams of professional diving qualifications. It offers practice questions, explanations, mock exams and progress tracking.",
        "The Service is a study aid only. It does not replace your course, your instructor, your own judgment or the official materials and standards of your training agency. If anything in the Service differs from your agency's official materials, the official materials always prevail.",
        "We do not guarantee that you will pass any exam, obtain any qualification or reach any result. Exam content, formats and pass marks are set by the training agencies and may change at any time without our knowledge.",
        "The Service is not diving instruction and is not operational guidance. Nothing in it may be used to plan or conduct a dive, to choose equipment or gases, or to make any medical or safety decision. Diving carries a risk of serious injury and death: always follow your training, your agency's standards and qualified professional advice.",
        "Okay Turtle is independent. Names of training agencies are used only to identify the exam you are preparing for. We are not affiliated with, endorsed, sponsored or approved by any training agency, and their names and trademarks belong to their respective owners.",
      ],
    },
    {
      h: "3. Your account",
      p: [
        "You must be at least 18 years old and able to enter into a binding contract to use the Service.",
        "You sign in with a link sent to your email address. You are responsible for giving a valid address that you control, for keeping access to your mailbox secure and for everything done through your account.",
        "An account is personal to one individual. It may not be shared, transferred, rented or sold. An account can be signed in on one device at a time: signing in elsewhere signs out the previous device.",
        "A free account gives access to a limited number of questions. We may change or end the free offer at any time.",
        "You can delete your account at any time from the Account page. Deleting your account ends your access, including any paid access that has not yet expired, without refund.",
      ],
    },
    {
      h: "4. Prices and payment",
      p: [
        `Divemaster tier: ${dm}. Instructor tier: ${inst}, which includes the Divemaster tier. Prices are in euros and include any value added tax that applies. The price that applies is the one shown at checkout when you order.`,
        `Each purchase is a single, one-off payment that opens ${ACCESS_DAYS} days of access to the tier you bought. There is no subscription and no automatic renewal: we never charge you again unless you place a new order.`,
        "Payment is processed by Stripe. We do not receive or store your card details. The contract is concluded when your payment is confirmed, and access opens at that moment. If a payment is delayed, access opens only once the payment has actually been received.",
        `If you buy again while your access is still running, the new ${ACCESS_DAYS} days are added after the end of your current access. Access cannot be paused, split, extended for non-use or transferred to another person.`,
        "We may change our prices at any time. A change never affects an order that has already been paid.",
      ],
    },
    {
      h: "5. Immediate access, right of withdrawal and refunds",
      p: [
        "If you are a consumer in the European Union, the law normally gives you 14 days to withdraw from a contract concluded online. That right is lost for digital content that is supplied immediately at your request.",
        "Before you pay, you tick a box by which you expressly ask us to give you access immediately, before the end of the 14-day withdrawal period, and you acknowledge that you therefore lose your right of withdrawal once access has started. We confirm this by email when your access opens.",
        "As a result, all sales are final and we do not refund a purchase once access has been opened, whether or not you used the Service, except where these Terms or mandatory law say otherwise.",
        `Where mandatory law nevertheless gives you a right of withdrawal despite the above, you may exercise it within 14 days of your purchase by sending a clear statement to ${email} (for example: "I withdraw from my contract for Okay Turtle access purchased on [date] with the email address [address]"). Because you asked us to start during the withdrawal period, you then owe us an amount in proportion to the access period that has elapsed up to the day you tell us; we refund the rest within 14 days, using the payment method you used.`,
        "If a payment is refunded, reversed or disputed with your bank or card issuer, the access it paid for is removed. Please contact us before opening a dispute: most problems can be solved faster directly.",
        "Nothing in this section limits the rights you have by law if the Service is not in conformity with the contract (see section 10).",
      ],
    },
    {
      h: "6. Acceptable use",
      p: [
        "You may use the Service only for your own personal exam preparation. You must not: copy, download in bulk, scrape, record or republish questions, answers or explanations; share your account or your login links; resell or give access to others; use bots, scripts or other automated means; attempt to bypass the free question limit, the device limit or any other technical restriction; interfere with the security or operation of the Service; reverse engineer it; use its content to train, test or improve any artificial intelligence model or to build a competing product; or use the Service in any unlawful way.",
        "If you breach these Terms, or if we reasonably suspect fraud or abuse, we may suspend or close your account and remove your access without notice. To the extent the law allows, no refund is due in that case. We may also claim compensation for the damage caused.",
      ],
    },
    {
      h: "7. Intellectual property",
      p: [
        `The Service and everything in it (questions, answers, explanations, texts, translations, design, software, the Okay Turtle name and logo) belong to ${company} or its licensors and are protected by copyright, database rights and other intellectual property laws.`,
        "For as long as you have access, we grant you a limited, personal, non-exclusive, non-transferable and revocable right to use the Service for your own exam preparation. No other right is granted. Any use not expressly allowed by these Terms requires our prior written consent.",
        "If you send us feedback, corrections or error reports, you allow us to use them freely and without payment to improve the Service.",
      ],
    },
    {
      h: "8. Content and translations",
      p: [
        "Questions are written for Okay Turtle in English and then translated automatically into other languages. Translations may contain errors. If a translation is unclear or differs from the English text, the English version prevails.",
        "We work to keep the content accurate and up to date, but we do not warrant that it is complete, free of errors or aligned at every moment with the current standards of every agency. You can report an error from any question, and we may correct, replace or withdraw any question at any time.",
      ],
    },
    {
      h: "9. Availability and changes to the Service",
      p: [
        "We aim to keep the Service available but do not promise that it will be uninterrupted or error-free. It may be unavailable during maintenance, updates or events outside our control. You need your own compatible device and internet connection.",
        "We may change, add or remove features and content, provided the Service remains suitable for its purpose during a paid access period.",
        "If we permanently discontinue the Service while you have paid access, we will refund the part of the price that corresponds to the days of access you lose. That refund is your only remedy for the discontinuation.",
      ],
    },
    {
      h: "10. Your legal rights as a consumer",
      p: [
        "If you are a consumer, you benefit from the legal guarantee of conformity for digital content and digital services under the law of your country. If the Service does not work as described, tell us at the contact address below and we will put it right within a reasonable time; if we cannot, you may be entitled to a price reduction or to end the contract, as the law provides.",
        "Nothing in these Terms removes or limits rights that the law does not allow to be removed or limited.",
      ],
    },
    {
      h: "11. Disclaimer and limitation of liability",
      p: [
        "Except for what these Terms and mandatory law expressly provide, the Service is supplied \"as is\" and \"as available\", without any warranty, express or implied, including as to accuracy, completeness, fitness for a particular purpose or results.",
        "To the fullest extent the law allows, we are not liable for: failing or being unable to sit an exam, or the result of any exam or course; course, exam, travel or re-sit fees; loss of income, profit, business, opportunity or employment; loss of data; any decision taken or any dive planned or conducted on the basis of the Service; or any indirect, incidental, special or consequential loss.",
        "To the fullest extent the law allows, our total liability to you for all claims relating to the Service is limited to the amount you paid us in the 12 months before the event giving rise to the claim. If you have only used the free Service, that amount is zero.",
        "Nothing in these Terms excludes or limits our liability for death or personal injury caused by our negligence, for fraud, for intentional misconduct or gross negligence, or for any liability that cannot be excluded or limited by law.",
        "We are not liable for any failure or delay caused by events beyond our reasonable control, such as failures of networks, hosting, payment or email providers, attacks on our systems, acts of authorities or natural events.",
      ],
    },
    {
      h: "12. Business users",
      p: [
        "If you use the Service in the course of a business or profession (for example as a dive center or instructor acting for your business), the rules that protect consumers do not apply to you: you have no right of withdrawal, all implied warranties are excluded, and you will compensate us for any claim, loss or cost arising from your breach of these Terms or from your misuse of the Service.",
      ],
    },
    {
      h: "13. Duration and termination",
      p: [
        "These Terms apply for as long as you have an account. You can end the contract at any time by deleting your account. We can end it by closing your account under section 6, or with 30 days' notice by email for any other reason, in which case we refund the part of the price that corresponds to the days of paid access you lose.",
        "Sections 6, 7, 11, 12 and 15 continue to apply after the contract ends.",
      ],
    },
    {
      h: "14. Changes to these Terms",
      p: [
        "We may update these Terms, for example to reflect changes in the law or in the Service. The current version is always published on this page with its date. If a change is significant, we will tell you by email or in the Service before it takes effect. A purchase is governed by the Terms in force on the day you made it. If you do not agree with a change, you may stop using the Service and delete your account.",
      ],
    },
    {
      h: "15. Governing law and disputes",
      p: [
        `Please contact us first at ${email}: we will try to resolve any complaint within 30 days.`,
        "These Terms are governed by the laws of the Republic of Bulgaria, and the courts of Sofia, Bulgaria have jurisdiction. If you are a consumer, this choice does not deprive you of the protection of the mandatory rules of the country where you live, and you may also bring proceedings before the courts of that country.",
        "If you are a consumer, you may also refer a dispute to an alternative dispute resolution body. In Bulgaria this is the Commission for Consumer Protection and its conciliation commissions (www.kzp.bg). We are not obliged to take part in such a procedure and will decide case by case.",
      ],
    },
    {
      h: "16. General",
      p: [
        "If a provision of these Terms is found invalid or unenforceable, it applies to the fullest extent the law allows and the other provisions remain in force. If we do not enforce a right, that is not a waiver of it. You may not transfer your rights or obligations under these Terms; we may transfer ours to a company that takes over the Service, without reducing your rights. These Terms, with the Privacy Policy and, for dive centers, the Dive Center Terms, are the entire agreement between you and us about the Service. We may send you notices at the email address of your account.",
      ],
    },
    { h: "17. Contact", p: [`${company}, ${address}. Email: ${email}`] },
  ];
}

function privacy({ company, address, email }: Pick<Identity, "company" | "address" | "email">): Section[] {
  return [
    {
      h: "1. Who is responsible for your data",
      p: [
        `The controller of your personal data is ${company}, ${address}, which operates Okay Turtle (the "Service"). For any question about your data or to exercise your rights, write to ${email}.`,
        "This policy is written in English only. It applies to everyone who uses the Service, in any language.",
      ],
    },
    {
      h: "2. The data we collect",
      p: [
        "Account data: your email address, your language, your units, the training agency and level you prepare for, and the dates your account was created and last signed in.",
        "Study data: the questions you were shown, your answers, your scores, your mock exams and the error reports you send.",
        "Purchase data: what you bought, when, the amount, the payment status and the references of the payment at Stripe. We never receive or store your card number.",
        "Optional profile data, only if you choose to give it: first name, age range, country, planned exam month, dive center, number of dives, goal and how you heard about us. You can leave these empty or clear them at any time from the Account page.",
        "Technical data: your IP address and basic request information, used by our server and by counters that limit abuse (for example too many login requests), and a security record of sensitive actions.",
        "Dive center invitations: if a dive center invites you, it gives us your email address so that we can send the invitation, before you have an account. If you do not activate the invitation, that address is used for nothing else.",
        "We do not ask for a password (you sign in with a link sent by email), we do not collect health data, and we do not buy data about you from third parties.",
      ],
    },
    {
      h: "3. Why we use your data and on what legal basis",
      p: [
        "To provide the Service (create your account, sign you in, show questions, record your progress, open the access you paid for, answer your requests): performance of our contract with you.",
        "To take and record payments, issue receipts and keep accounting records: performance of the contract and our legal obligations.",
        "To send you service emails (login links, welcome message, confirmation that your access is open, notice that it has ended, dive center invitations): performance of the contract and our legitimate interest in informing you about your account.",
        "To keep the Service secure, prevent fraud and abuse, enforce the free question limit and our Terms, and defend legal claims: our legitimate interest in protecting the Service.",
        "To improve the questions using statistics on how they are answered, in a form that no longer identifies you: our legitimate interest in the quality of the Service.",
        "To adapt the Service with your optional profile data and to send you marketing emails: your consent. We only send marketing emails if you ticked the box for it, and you can withdraw your consent at any time from the Account page.",
        "We do not sell your data, we do not use it for advertising, and we do not make decisions about you by automated means that produce legal or similarly significant effects.",
      ],
    },
    {
      h: "4. Who receives your data",
      p: [
        "Stripe Payments Europe, Limited (Ireland) processes payments, calculates tax and helps prevent payment fraud. Stripe receives your email address and your payment details directly, and acts partly as an independent controller under its own privacy policy.",
        "Resend, Inc. (United States) sends our emails. It receives your email address and the content of the emails we send you.",
        "OVHcloud (OVH SAS, France) hosts our server and database, including their backups, in the European Union.",
        "A dive center that offered you access sees your scores by topic and your mock exams only if you agreed to share them. You can stop sharing at any time from the Account page. The center always knows that the invitation it sent to your address was activated.",
        "We may also disclose data to professional advisers, to authorities or courts when the law requires it, and to a successor if the Service is transferred to another company, under the same protections.",
        "These providers act on our instructions under data processing agreements, except where stated otherwise. We share nothing with anyone else.",
      ],
    },
    {
      h: "5. Transfers outside the European Economic Area",
      p: [
        "Our server is located in the European Union. Resend, and in some cases Stripe, process data in the United States. These transfers are covered by the European Commission's standard contractual clauses or by the provider's certification under the EU-U.S. Data Privacy Framework. You can ask us for a copy of the relevant safeguards.",
      ],
    },
    {
      h: "6. How long we keep your data",
      p: [
        `Account, profile and study data: for as long as your account exists. An account with no sign-in, no practice and no running access for ${INACTIVE_ACCOUNT_YEARS} years is erased automatically.`,
        "When your account is deleted, by you or automatically: your email address, your profile, your access and your error reports are erased. Your answers are kept in a form that no longer identifies you, for question statistics only. A one-way fingerprint of your email address is kept so that the free questions cannot be used again by deleting and recreating an account; it does not allow us to recover your address.",
        "Purchase and invoicing records: 10 years, as required by accounting and tax law. After your account is deleted they are no longer linked to your email address in our database.",
        `Sign-in sessions: up to ${SESSION_DAYS} days. Login links: valid ${MAGIC_LINK_MINUTES} minutes and deleted the following day. Accounts whose first login link was never used: deleted after one day.`,
        "Abuse counters: 2 days. Payment notifications received from Stripe: 90 days. Server logs and database backups: a short period, after which they are overwritten.",
        "Dive center invitations: until the invitation is activated, cancelled or expires; the address is then kept by the center's record only as long as needed to show how its units were used, and is masked if you delete your account.",
      ],
    },
    {
      h: "7. Cookies",
      p: [
        "We use strictly necessary cookies only: one that keeps you signed in, and two that last at most one hour and remember, while you sign in, the level you just chose and the page to bring you back to. They do not require consent.",
        "We use no advertising cookies, no analytics cookies and no third-party trackers. When you pay, you are taken to a page hosted by Stripe, which sets its own cookies under its own policy.",
      ],
    },
    {
      h: "8. Your rights",
      p: [
        "You have the right to access your data, to have it corrected, to have it erased, to restrict or object to its processing, to receive it in a portable format and to withdraw a consent you gave, at any time and without affecting what was done before.",
        `You can download a copy of your data, change your profile and marketing choice, and delete your account yourself from the Account page. For anything else, write to ${email}. We answer within one month. We may ask you to confirm that you control the email address of the account.`,
        "You also have the right to lodge a complaint with a data protection authority. Ours is the Bulgarian Commission for Personal Data Protection, 2 Prof. Tsvetan Lazarov Blvd., Sofia 1592, Bulgaria, kzld@cpdp.bg, www.cpdp.bg. You may also contact the authority of the country where you live.",
      ],
    },
    {
      h: "9. Security",
      p: [
        "We protect your data with measures suited to the risk: encrypted connections, no stored passwords, sign-in tokens stored only in hashed form, restricted administrator access, and a database that is not exposed to the internet. No system is perfectly secure; if a breach is likely to put your rights at risk, we will inform you and the authority as the law requires.",
      ],
    },
    {
      h: "10. Age",
      p: ["The Service is intended for adults preparing for professional qualifications. It is not directed at anyone under 18, and we do not knowingly collect data from minors. If you believe a minor has created an account, tell us and we will delete it."],
    },
    {
      h: "11. Changes to this policy",
      p: ["We may update this policy when the Service or the law changes. The current version is always published on this page with its date. If a change is significant, we will tell you by email or in the Service."],
    },
    { h: "12. Contact", p: [`${company}, ${address}. Email: ${email}`] },
  ];
}

function imprint({ company, address, registration, vat, email }: Identity): Section[] {
  return [
    {
      h: "Publisher",
      p: [
        company,
        `Registered office: ${address}`,
        `Registration number: ${registration}`,
        `VAT number: ${vat}`,
        `Contact: ${email}`,
      ],
    },
    {
      h: "Hosting",
      p: ["OVH SAS (OVHcloud), 2 rue Kellermann, 59100 Roubaix, France, www.ovhcloud.com."],
    },
    {
      h: "Independence and trademarks",
      p: [
        "Okay Turtle is an independent practice tool. Names of training agencies are used only to identify the exam being prepared. Okay Turtle is not affiliated with, endorsed, sponsored or approved by these agencies. All agency names and trademarks belong to their respective owners.",
      ],
    },
    {
      h: "Intellectual property",
      p: [
        `© ${company}. All rights reserved. The questions, explanations, texts, design and software of Okay Turtle may not be copied, extracted, republished or used to train artificial intelligence models without our prior written consent.`,
      ],
    },
    {
      h: "Reporting a problem",
      p: [
        `To report an error in a question, use the report button shown with each question. To report content that you believe infringes your rights, or any other legal matter, write to ${email} with enough detail for us to identify the content. We review every notice and act promptly where it is justified.`,
      ],
    },
    {
      h: "Disclaimer",
      p: [
        "Okay Turtle is a study aid. It is not diving instruction, it does not replace official training materials, and it must not be used to plan or conduct a dive. See the Terms and Conditions for details.",
      ],
    },
  ];
}

function centerTerms({ company, email }: Pick<Identity, "company" | "email">): Section[] {
  return [
    {
      h: "1. Purpose",
      p: [
        `These Dive Center Terms apply to dive centers, schools and other professionals (the "Center") that buy Okay Turtle access for their students from ${company} ("we", "us"). They govern a sale between businesses and apply in addition to our Terms and Conditions. If the two conflict, these Dive Center Terms prevail.`,
        "By requesting a center space or buying a pack, the person acting for the Center confirms that they are authorised to bind it and that the Center acts for its business. Consumer protection rules, including any right of withdrawal, do not apply.",
        "These terms are written in English only, and the English text is the only binding version.",
      ],
    },
    {
      h: "2. Center space",
      p: [
        "The center space is attached to the account of its manager. It opens once we have checked the Center. We may refuse a request without giving reasons.",
        "The Center must give accurate information and keep it up to date, and is responsible for everything done through its space.",
        "We may suspend or close a center space that is used in breach of these terms or in case of suspected fraud. Access already activated by students stays valid until it expires.",
      ],
    },
    {
      h: "3. Units and packs",
      p: [
        `One unit gives one student ${ACCESS_DAYS} days of access. Units are sold in packs, at a price per unit that falls with the size of the pack. Prices are in euros and exclude value added tax, which is added at checkout where it applies. The price that applies is the one shown before payment.`,
        "Payment is made in full when ordering, through Stripe. An invoice is issued for each purchase. The Center is responsible for the accuracy of the billing details and VAT number it provides.",
        "A unit is used only when the student activates their access. Units that have not been used expire 12 months after payment and are then lost, without refund or compensation.",
        "Units are for the Center's own students only. They may not be resold, auctioned, given to the public or transferred to another business.",
      ],
    },
    {
      h: "4. Refunds",
      p: [
        "For 14 days after payment, the Center may ask for a refund of the units of a pack that have never been used, at the price paid per unit. Units that have been used, and units of a pack paid more than 14 days ago, are not refunded.",
        "If a payment is refunded, reversed or disputed, the corresponding unused units are withdrawn from the Center's stock.",
      ],
    },
    {
      h: "5. Students' data",
      p: [
        "The Center gives us the email addresses of the students it invites. The Center confirms that it is entitled to share those addresses with us for that purpose and that it has informed its students. It uses the invitation feature only for its own students and never for unsolicited marketing.",
        "The Center sees a student's progress only if the student agrees, and no longer once the student withdraws that agreement. The Center uses that information only to support the student's training, keeps it confidential and complies with data protection law as an independent controller of the data it holds.",
        "The Center will compensate us for any claim, fine, loss or cost arising from addresses it was not entitled to share or from its misuse of students' data.",
      ],
    },
    {
      h: "6. No guarantee and limitation of liability",
      p: [
        "The Service is a study aid supplied \"as is\". We do not guarantee the results of any student, the continuous availability of the Service or its alignment at every moment with the standards of any agency. All implied warranties are excluded to the fullest extent the law allows.",
        "We are not liable for indirect or consequential loss, loss of profit, revenue, business or reputation, or for claims brought by the Center's students or customers. Our total liability to the Center, for all claims together, is limited to the amount the Center paid us in the 12 months before the event giving rise to the claim. Nothing limits liability for fraud, intentional misconduct or gross negligence, or any liability that cannot be limited by law.",
      ],
    },
    {
      h: "7. Duration and changes",
      p: [
        "The Center may close its space at any time; unused units are then lost, except for the refund provided in section 4. We may change these terms or our prices for future purchases; the terms in force on the day of a purchase govern that purchase.",
      ],
    },
    {
      h: "8. Governing law and jurisdiction",
      p: ["These terms are governed by the laws of the Republic of Bulgaria. The courts of Sofia, Bulgaria have exclusive jurisdiction over any dispute relating to them."],
    },
    { h: "9. Contact", p: [email] },
  ];
}
