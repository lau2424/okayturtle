# 08. Parcours

Parcours proposé à partir des décisions prises. Les écrans sont décrits, pas encore maquettés.

Principes : mobile d'abord, utilisable en connexion faible, écrans de quiz et d'examen sobres, humour réservé aux messages et aux illustrations. Voir `18-charte-graphique.md`.

## Parcours candidat

| # | Écran | Contenu | Règles |
|---|---|---|---|
| 1 | Accueil | Promesse, choix de la langue, bouton « Commencer gratuitement » | Langue détectée puis inscrite dans l'URL |
| 2 | Choix de la fédération | Liste des fédérations par nom, sans logo | Seules les fédérations dont le format est renseigné sont ouvertes |
| 3 | Choix du niveau | Niveaux de la fédération choisie | Affiche le format de l'examen : domaines, nombre de questions, durée, seuil |
| 4 | Inscription | Adresse e-mail seule | Même message que l'adresse ait un compte ou non |
| 5 | Lien magique | « Regarde ta boîte e-mail » | Lien à usage unique, durée courte |
| 6 | Tableau de bord | Indicateur « prêt pour l'examen », scores par domaine, dernières séances, actions principales | Mascotte sur l'état vide |
| 7 | Nouvelle séance | Choix : 20 ou 30 questions, un domaine ou tous, ou « mes erreurs » | Compte gratuit : quota limité, affiché clairement |
| 8 | Question | Énoncé, quatre propositions, progression | Bonne réponse et explication envoyées seulement après la réponse |
| 9 | Correction | Juste ou faux, explication, boutons de signalement | Icône et libellé en plus de la couleur |
| 10 | Fin de séance | Score, détail par domaine, évolution, questions ratées | Enregistré dans l'historique |
| 11 | Examen blanc | Rappel du format, chronomètre, navigation entre questions, pas de correction avant la fin | Chronomètre et correction côté serveur |
| 12 | Résultat d'examen | Réussi ou non selon le seuil, score par domaine, revue des réponses | Alimente l'indicateur « prêt pour l'examen » |
| 13 | Historique et statistiques | Par séance et par domaine, évolution dans le temps | |
| 14 | Offre | Les deux paliers, ce que chacun contient, durée d'un mois | Renonciation au droit de rétractation à cocher avant paiement |
| 15 | Paiement | Page hébergée par Stripe, dans la langue du candidat | |
| 16 | Retour de paiement | « Paiement reçu, accès en cours d'activation » | L'accès vient du webhook, jamais de cette page |
| 17 | Compte | Langue, unités, fédération et niveau, date de fin d'accès, prolongation, export et suppression des données | |
| 18 | Récapitulatif partageable | Scores par domaine et examens blancs | Généré à la demande du candidat, lien révocable ou fichier |

## Cas à traiter dans le parcours

- **Fin d'accès.** Rappel avant l'échéance, puis écran proposant la prolongation à prix réduit. L'historique reste consultable.
- **Connexion ailleurs.** Une nouvelle connexion ferme l'ancienne session. L'ancien appareil affiche un message clair.
- **Perte de réseau en séance.** La réponse en cours est renvoyée au retour du réseau. En examen blanc, le chronomètre du serveur continue.
- **Examen blanc interrompu.** Reprise possible tant que le temps n'est pas écoulé. Ensuite, l'examen est clos avec les réponses enregistrées.
- **Changement de fédération ou de niveau.** Possible depuis le compte, dans la limite du palier acheté.
- **Question retirée en cours de séance.** Elle est neutralisée dans le score.

## Signalement depuis une question

Deux boutons distincts sur l'écran de correction :

- « Il y a une erreur » : motif et commentaire libre.
- « Traduction incorrecte » : champ pour proposer le texte corrigé.

## Parcours administrateur

| Écran | Contenu |
|---|---|
| Connexion | Lien magique, session courte, e-mail d'alerte à chaque connexion |
| File des signalements | Erreurs de fond et corrections de traduction, à accepter, refuser ou modifier |
| Questions | Recherche, filtres par statut, domaine, fédération, langue ; relecture avec le passage source ; changement de statut |
| Formats d'examen | Édition de la configuration de chaque couple fédération et niveau, avec la source de chaque valeur |
| Utilisateurs | Recherche, état de l'accès, prolongation manuelle, blocage, suppression |
| Ventes | Paiements, chiffre d'affaires, conversion essai vers payant, par palier et par langue |
| Journal | Actions d'administration, connexions admin, alertes d'aspiration |

## Parcours formateur

Aucun au MVP. Le formateur reçoit, si le candidat le décide, le récapitulatif de l'écran 18.
