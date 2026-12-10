# Questions ouvertes

Ce qui reste à fournir, à vérifier ou à trancher. Dernière mise à jour : 2026-12-09.

## Bloquant pour la suite

| # | Question | Qui | Document |
|---|---|---|---|
| 1 | Format d'examen de chaque couple fédération et niveau : domaines, nombre de questions, durée, seuil | Porteur du projet | 04 |
| 2 | Pour chaque fédération, quels niveaux entrent dans le palier Divemaster et dans le palier moniteur | Porteur du projet | 04 |
| 3 | PDF déposés dans `sources/`, avec origine et droits de chacun | Porteur du projet, Claire | 12 |
| 4 | Choix techniques appliqués au premier développement (fiche 017) : à confirmer ou corriger | Porteur du projet | 09 |
| 5 | Authentification : écrite sur mesure (fiche 017). À confirmer | Porteur du projet, Nadia | 09 |
| 6 | Modèle de données appliqué tel que proposé : à confirmer | Porteur du projet | 10 |

## Produit

| # | Question | Document |
|---|---|---|
| 7 | Taille du quota gratuit (provisoire dans le code : 20 questions) | 10, 11 |
| 8 | Prix de la prolongation, par palier | 11 |
| 9 | Passage du palier Divemaster au palier moniteur : différence ou achat complet | 11 |
| 10 | Devises : euro seul ou prix locaux | 11 |
| 11 | Code de réduction pour les formateurs | 11 |
| 12 | Calcul exact de l'indicateur « prêt pour l'examen » | 08 |
| 13 | Forme du récapitulatif partageable : lien révocable, fichier ou e-mail | 08 |
| 14 | Traduction manquante : repli sur l'anglais ou question exclue | 07, 16 |
| 15 | Entraînement en QCM pour une fédération dont l'examen n'est pas un QCM | 04 |
| 16 | Durée de conservation de l'historique après la fin d'accès | 10, 12 |
| 17 | Ordre de coupe si le périmètre ne tient pas dans le mois | 03 |

## Contenu

| # | Question | Document |
|---|---|---|
| 18 | La FFESSM a-t-elle un équivalent des « standards » à l'examen | 04 |
| 19 | Liste définitive des domaines et découpage par fédération | 05 |
| 20 | Nombre de niveaux de difficulté et leur définition | 05 |
| 21 | Taux d'échantillonnage de la relecture hors domaines sécurité | 06 |
| 22 | Cible de 1 500 questions à confirmer après le lot pilote | 05 |
| 23 | Suivi des mises à jour des standards de chaque fédération | 06 |

## Langues

| # | Question | Document |
|---|---|---|
| 24 | Chinois : simplifié, traditionnel ou les deux | 07 |
| 25 | Portugais : Portugal, Brésil ou les deux | 07 |
| 26 | Espagnol : Espagne, Amérique latine ou neutre | 07 |
| 27 | Glossaire des neuf langues hors anglais et français | glossaire |
| 28 | Système d'unités par défaut de chaque fédération et région | 04, 07 |

## Marché

| # | Question | Document |
|---|---|---|
| 29 | Nombre de candidats par an et par fédération | 01 |
| 30 | Recensement des outils concurrents, leurs prix et leurs langues | 01 |
| 31 | Usage de la liste de 15 000 adresses de centres | 12, 17 |

## Juridique et administratif

| # | Question | Document |
|---|---|---|
| 32 | Analyse du risque de droit d'auteur, surtout sur les standards, à faire avant une cession | 12 |
| 33 | Formulation de la renonciation au droit de rétractation | 12 |
| 34 | TVA : guichet unique, paramétrage de Stripe Tax, ventes hors Union | 12 |
| 35 | ~~Loi applicable et langue de référence des conditions de vente~~ Tranché : droit bulgare, anglais seul (décision 024) | 12 |
| 36 | ~~Durées de conservation des données~~ Tranché (décision 024). Restent à fixer : durée des journaux nginx et sauvegardes externes | 12 |
| 37 | Mesure d'audience : laquelle, avec ou sans consentement | 12 |
| 38 | Nom définitif, nom de domaine, disponibilité de la marque | 17 |

## Technique

| # | Question | Document |
|---|---|---|
| 39 | Fournisseur du VPS, localisation, dimensionnement, coût | 09 |
| 40 | Stockage des sauvegardes : fournisseur, localisation, coût | 09 |
| 41 | Frais Stripe pour une société bulgare, coût de Stripe Tax | 09 |
| 42 | Résolu : sortie `standalone`, image construite et testée le 2026-12-08 | 09 |
| 43 | Seuils de limitation de fréquence et de détection d'aspiration | 13 |
| 44 | Durée de la session candidat et de la session admin, durée du lien magique | 13 |
| 45 | Polices provisoires en place (Fredoka, Nunito Sans) : à confirmer | 18 |
| 46 | Mascotte et pictogrammes : première version dessinée en SVG dans le code, à juger. Logo à créer | 18 |
| 47 | Traduction de l'interface dans les neuf langues hors anglais et français | 07 |
| 48 | Sauvegardes chiffrées externes et durcissement du VPS : à mettre en place | 09, 13 |
| 49 | Export des données personnelles : fait le 2026-12-08. Récapitulatif partageable : pas encore développé | 03, 08 |
| 50 | Résolu le 2026-12-08 : e-mail envoyé aux administrateurs à chaque connexion admin (à vérifier avec un vrai compte Resend) | 13 |
| 51 | Résolu le 2026-12-08 : 12 séances par heure et 300 questions servies par jour et par compte | 13 |
| 52 | Résolu le 2026-12-08 : examen blanc réservé aux comptes payants | 03, 11 |
| 53 | Résolu le 2026-12-08 : un achat ouvre toutes les fédérations du palier | 11 |
| 54 | Prix de la prolongation : tant qu'aucun prix réduit n'est configuré dans Stripe, la prolongation est au tarif normal et la page des tarifs le dit | 11 |
| 55 | Pages légales : réécrites en anglais le 2026-12-10 (décision 024), non relues par un juriste. Le bandeau « projet » reste tant que `LEGAL_REVIEWED` ne vaut pas 1 | 12 |
| 56 | Noms réels des niveaux saisis le 2026-12-08 à partir des sites des fédérations. À confirmer par le porteur du projet : FSGT, FEDAS, LIFRAS, NELOS (voir 04) | 04 |
| 57 | Résolu le 2026-12-08 : boutons principaux en terracotta foncé #B84A36 | 18 |
| 58 | Résolu le 2026-12-08 : à la suppression du compte, les réponses sont gardées sous forme anonyme | 12 |
| 59 | Résolu le 2026-12-08 : théorie en tronc commun, standards par fédération, SSI et PADI en premier (décision 020) | 04, 06 |
| 60 | Résolu le 2026-12-08 : une fédération sans standards reste vendable, avec la mention « standards à venir » | 11 |
| 61 | Lot pilote 01 (50 questions de théorie commune) importé en brouillon : à relire par le porteur du projet avant toute montée en volume | 06 |
| 62 | Formats d'examen SSI et PADI : à relever dans les documents officiels (nombre de questions, durée, seuils) | 04 |

## Offre centres de plongée

Voir `21-offre-centres.md`.

| # | Question | Document |
|---|---|---|
| 63 | Résolu le 2026-12-09 : prix hors taxe pour les centres, toutes taxes comprises pour les élèves. Reste la TVA d'un centre hors Union ou sans numéro de TVA | 21, 12 |
| 64 | Comptabilisation des unités prépayées et des unités perdues à l'expiration | 21 |
| 65 | Seuils de limitation de fréquence pour l'envoi d'invitations et pour l'activation | 21, 13 |
| 66 | Rappel d'invitation à 7 jours : oui ou non | 21 |
| 67 | Contestation de paiement sur un lot : unités restantes retirées, centre suspendu, accès activés conservés. À confirmer | 21 |
| 68 | Plusieurs membres par centre (instructeurs) dans une version suivante | 21 |
| 69 | Prix des lots dans d'autres devises, si la question 10 aboutit à des prix locaux | 21, 11 |
| 70 | Code ou lien de parrainage pour un élève de centre qui achète ensuite lui-même | 21, 11 |
