# Okay Turtle : documentation du projet

Préparation aux examens professionnels de plongée (Divemaster, moniteur) par questions à choix multiple.
« Okay Turtle » est un nom de travail, modifiable.

Dernière mise à jour : 2026-12-09.

## Règle de lecture

Chaque document sépare trois choses :

- **Décidé** : tranché par le porteur du projet.
- **Proposé** : recommandation de l'équipe, pas encore validée.
- **Ouvert** : information manquante, renvoyée vers `questions-ouvertes.md`.

## État des documents

| Document | Contenu | État |
|---|---|---|
| [01-vision.md](01-vision.md) | Problème, cible, proposition de valeur, objectifs | Décidé, chiffres de marché ouverts |
| [02-personas.md](02-personas.md) | Candidat Divemaster, candidat moniteur, formateur | Hypothèses à confirmer sur le terrain |
| [03-perimetre-mvp.md](03-perimetre-mvp.md) | Inclus, exclu, pourquoi | Décidé |
| [04-federations-et-niveaux.md](04-federations-et-niveaux.md) | Formats d'examen par fédération et niveau | Liste décidée, **formats à fournir** |
| [05-banque-de-questions.md](05-banque-de-questions.md) | Structure, domaines, difficulté, règles | Décidé, liste des domaines à confirmer |
| [06-pipeline-questions.md](06-pipeline-questions.md) | Des sources à la question publiée | Décidé dans les grandes lignes, détails proposés |
| [07-internationalisation.md](07-internationalisation.md) | Langues, unités, traduction | Décidé |
| [08-parcours-ux.md](08-parcours-ux.md) | Parcours écran par écran | Proposé à partir des décisions |
| [09-architecture.md](09-architecture.md) | Stack, hébergement, coûts | Stack imposée et VPS décidés, reste **proposé** |
| [10-modele-de-donnees.md](10-modele-de-donnees.md) | Entités, relations, règles métier | **Proposé** |
| [11-modele-economique.md](11-modele-economique.md) | Prix, offres, canaux, indicateurs | Décidé, prix de prolongation ouvert |
| [12-juridique.md](12-juridique.md) | Droit d'auteur, marques, RGPD, CGV | Positions décidées, registre des sources vide |
| [13-securite.md](13-securite.md) | Menaces, règles, secrets, checklist | Décidé |
| 14-backlog.md | User stories | Phase 3, pas commencé |
| 15-sprints.md | Plan de sprints | Phase 3, pas commencé |
| [16-plan-de-test.md](16-plan-de-test.md) | Stratégie de test, cas limites | Proposé |
| [17-lancement.md](17-lancement.md) | Premiers utilisateurs | Canaux décidés, plan proposé |
| [18-charte-graphique.md](18-charte-graphique.md) | Couleurs, typographie, mascotte | Décidé |
| [19-documents-sources.md](19-documents-sources.md) | Documents de référence à récupérer | Liste de travail |
| [20-mise-en-production.md](20-mise-en-production.md) | Liste de contrôle du passage en production : banque, migrations, validation, import | À suivre le jour J |
| [21-offre-centres.md](21-offre-centres.md) | Lots d'accès vendus aux centres de plongée, invitations des élèves, suivi avec accord | Décidé, fonctionnalité future |
| [decisions/](decisions/) | Une fiche par décision importante | 21 fiches |
| [questions-ouvertes.md](questions-ouvertes.md) | Ce qui reste à vérifier ou à trancher | À traiter |
| [glossaire.md](glossaire.md) | Vocabulaire plongée et produit | Amorce anglais et français |

## État du code

Premier développement livré le 2026-12-08, avec des **données de démonstration** (72 questions fictives en anglais et en français). Depuis le 2026-12-09, l'examen blanc a un format décidé : 50 questions, 60 minutes, seuil 75 %. Voir le `README.md` à la racine pour lancer le site.

| Fait | Pas encore fait |
|---|---|
| Parcours candidat complet : accueil, fédération, niveau, compte, séances, examen blanc, résultats, historique, statistiques, erreurs | Interface traduite dans neuf langues (repli sur l'anglais) |
| Lien magique, session unique, quota gratuit, export des données | Récapitulatif partageable |
| Paiement Stripe et webhook (testés par simulation, pas avec un vrai compte) | Prix de prolongation, e-mails de rappel de fin d'accès |
| Signalements, panneau d'admin, alerte e-mail de connexion admin | |
| Onze langues dans l'URL (les neuf non traduites affichent l'anglais, de gauche à droite, sans indexation), métrique et impérial, script de sauvegarde | Planification des sauvegardes, durcissement du VPS |
| En-têtes de sécurité, CSP avec nonce, limitation de fréquence | Chaîne de production des vraies questions |
| Image Docker de production | Backlog et sprints (phase 3) |

## Ce qui bloque la suite

1. Les formats d'examen de chaque couple fédération et niveau (`04`).
2. Les PDF dans `sources/` et leur origine, document par document (`12`).
3. La confirmation des choix techniques appliqués (fiche 017).

Le feu vert au développement a été donné le 2026-12-08. Aucune génération en masse de vraies questions n'a eu lieu : elle attend les documents sources et le lot pilote.
