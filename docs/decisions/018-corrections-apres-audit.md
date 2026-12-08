# 018. Corrections après l'audit du 2026-12-08

## Contexte

Un audit complet du code a relevé des blocages avant vente, des bugs, des faiblesses de sécurité et des écarts avec les décisions. Le porteur du projet a demandé de tout corriger, sauf la création du dépôt git et les essais réels de Stripe et de Resend.

## Ce qui a changé

**Banque de questions**
- Import par fichier JSON : `npm run questions:import -- lot.json` (contrôle seul), puis `--apply`. Les questions arrivent en brouillon.
- L'admin règle le domaine, les marques, la source, les niveaux concernés et la bonne réponse. Changer la bonne réponse repasse la question en brouillon.
- Les questions et formats de démonstration ne sont jamais servis en production.
- Le seed de démonstration refuse toute base qui n'est pas locale. Le référentiel (fédérations, domaines, niveaux) s'installe à part, sans rien effacer : `npm run db:reference`.

**Séances**
- Tailles : 20 ou 30 questions, comme décidé. La taille 10 est retirée.
- Le quota gratuit compte les réponses données, plus les questions distribuées. Il est partagé entre les alias d'une même adresse et vérifié sous verrou.
- Le chronomètre d'examen décompte une durée fournie par le serveur. L'heure de l'appareil ne joue plus.
- Une question retirée disparaît des séances en cours.
- Les séances abandonnées depuis plus d'un jour sont fermées ou supprimées.
- Les statistiques par domaine couvrent toutes les fédérations du candidat.
- Signalement possible depuis la revue d'un examen blanc.

**Compte et connexion**
- Limite de connexion par adresse IP portée à 60 demandes en 10 minutes (wifi partagé d'un centre).
- Une nouvelle demande de lien n'annule plus les liens précédents.
- Les comptes jamais confirmés sont purgés après un jour et ne comptent plus dans les statistiques.
- Un échec d'envoi d'e-mail est inscrit au journal.
- Les unités suivent la fédération tant que le candidat ne les a pas choisies.
- Export des données personnelles depuis la page Compte.
- Suppression de compte : adresse et accès effacés, réponses gardées sous forme anonyme.
- E-mail d'alerte à chaque connexion admin.

**Paiement**
- Remboursement total ou litige : l'accès ouvert par la commande est retiré. Événements Stripe à activer : `charge.refunded`, `charge.dispute.created`.
- Achat du palier Divemaster refusé à un détenteur du palier moniteur.

**Protection de la banque**
- 12 séances par heure et 300 questions servies par jour et par compte. Tout dépassement est refusé et journalisé.

**Site**
- Pages légales (conditions, confidentialité, mentions légales) en projet, marquées comme telles.
- `robots.txt`, `sitemap.xml` avec langues alternatives, icônes PNG pour l'installation.
- Heures affichées dans le fuseau de l'appareil.
- La page des tarifs annonce « français et anglais », plus « 11 langues ».
- Navigation au clavier dans les propositions, contraste des boutons principaux.
- Ménage automatique des tables techniques, au plus une fois par heure.

## Non traité

- Dépôt git, essais réels de Stripe et de Resend : exclus par le porteur du projet.
- Avis de sécurité de `drizzle-kit` : déjà à la dernière version, la faille vient d'une de ses dépendances. Outil de développement, absent de l'image de production.
- Interface dans les neuf autres langues, récapitulatif partageable, durcissement du VPS.

## Arbitrages du porteur du projet (2026-12-08)

| Sujet | Décision |
|---|---|
| Plafond anti-aspiration | 300 questions servies par jour et par compte, 12 séances par heure |
| Pages légales | Projets gardés en ligne avec le bandeau « projet de texte » jusqu'à relecture |
| Blocage de la vente sans identité de l'éditeur | **Retiré.** Réserve de Claire : vendre avec des mentions légales incomplètes expose la société |
| Boutons principaux | Terracotta foncé #B84A36 |
| Suppression de compte | Réponses gardées sous forme anonyme |
| Prolongation | Tarif normal, annoncé sur la page, tant qu'aucun prix réduit n'est configuré |
| Examen blanc | Réservé aux comptes payants |
| Périmètre d'un achat | Toutes les fédérations du palier |
