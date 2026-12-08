# 12. Juridique et conformité

Ce document consigne les positions prises et les points à faire vérifier. Il ne remplace pas l'avis d'un avocat ou d'un comptable.

## Structure

Société établie en **Bulgarie**, État membre de l'Union européenne.

## Droit d'auteur sur les sources

**Décidé :**

- Les sources sont des manuels officiels de fédérations et des livres du commerce.
- Elles servent uniquement de référence de connaissances. Elles ne sont jamais diffusées, ni servies par l'application, ni versées dans le dépôt de code.
- Les questions sont rédigées avec une formulation entièrement nouvelle. Aucun passage recopié, aucune question d'examen existante reprise.
- Pas de consultation d'avocat avant le lancement. **Risque résiduel accepté par le porteur du projet.**

**Réserve de Claire, maintenue :**

- Ne pas diffuser les documents réduit le risque sans l'annuler.
- Les connaissances de physique ou de physiologie sont communes à tous. Les **standards** sont un contenu propre à chaque fédération : c'est la partie la plus exposée.
- Un acheteur du produit demandera cette analyse. Elle est à faire au plus tard avant une cession.

### Registre des sources

À remplir **avant toute génération**, une ligne par document déposé dans `sources/`.

| Fichier | Titre | Éditeur ou fédération | Langue | Édition, date | Comment il a été obtenu | Droits détenus | Domaines couverts |
|---|---|---|---|---|---|---|---|
| `sources/us-navy/us-diving-manual-rev7.pdf` | U.S. Navy Diving Manual, SS521-AG-PRO-010 | Naval Sea Systems Command (marine américaine) | Anglais | Revision 7, 1er décembre 2016 (ce n'est pas la « Change A » de 2018) | Téléchargé le 2026-12-08 depuis une copie hébergée par l'Arizona State University, le site officiel NAVSEA refusant les téléchargements automatisés | Œuvre du gouvernement américain, « approved for public release, distribution unlimited » | Physique, physiologie, décompression |

## Marques des fédérations

- Les noms servent seulement à indiquer l'examen préparé.
- Aucun logo, aucune charte graphique imitant celle d'une fédération.
- Mention sur le site et dans les conditions : produit indépendant, sans lien ni approbation des fédérations citées.
- Pas de nom de fédération dans le nom du produit ni dans le nom de domaine.

## Données personnelles (RGPD)

| Point | Position |
|---|---|
| Responsable du traitement | La société bulgare |
| Autorité de contrôle | Autorité bulgare de protection des données |
| Données collectées | Adresse e-mail, langue, fédération et niveau, réponses et scores, historique d'achat, journaux techniques |
| Données non collectées | Données de carte (traitées par Stripe), mot de passe (lien magique) |
| Sous-traitants | Stripe, Resend, hébergeur du VPS, stockage des sauvegardes |
| Droits | Export et suppression depuis le compte |
| Conservation | Durées à fixer, voir questions ouvertes |
| Cookies | Cookie de session uniquement nécessaire. Toute mesure d'audience est à choisir pour éviter le bandeau, ou à soumettre au consentement |

À produire : politique de confidentialité, registre des traitements, accords avec les sous-traitants, localisation du VPS et des sauvegardes.

## Vente

- **Conditions générales de vente** dans les onze langues. La version de référence et la loi applicable sont à définir.
- **Droit de rétractation.** Pas de remboursement : le candidat demande l'accès immédiat et renonce expressément à son droit de rétractation avant de payer, comme le droit européen le permet pour un contenu numérique. La formulation exacte, la case à cocher et la confirmation par e-mail sont à faire valider.
- **TVA.** Ventes de services numériques à des particuliers dans toute l'Union : TVA du pays de l'acheteur, déclarée par le guichet unique. Stripe Tax peut la calculer, à condition d'avoir déclaré les enregistrements. À mettre en place avec un comptable.
- **Ventes hors Union.** Obligations fiscales par pays à examiner selon les volumes.
- **Mentions légales** de la société sur le site.

## Prospection par e-mail

Le porteur du projet dispose d'environ 15 000 adresses de centres de plongée **collectées sur le web**.

- Resend interdit dans ses règles d'usage les messages non sollicités, y compris vers des adresses collectées. Un tel envoi peut faire fermer le compte sans préavis, et couperait les e-mails de connexion.
- Les règles de prospection entre professionnels varient d'un pays à l'autre. Les adresses nominatives sont des données personnelles.
- **Position de Claire :** pas d'envoi en masse à cette liste en l'état. Pistes dans `17-lancement.md`.

## Contenu et responsabilité

- L'application est un outil d'entraînement. Elle ne remplace ni la formation ni les documents officiels, et ne garantit pas la réussite.
- La mention « traduction automatique, la version anglaise fait foi » a été retirée de l'écran de question (2026-12-08). À reprendre dans les conditions d'utilisation.
- Procédure de retrait rapide d'une question signalée comme fausse.
