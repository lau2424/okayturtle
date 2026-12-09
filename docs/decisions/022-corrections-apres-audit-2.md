# 022. Corrections après l'audit du 2026-12-09

## Contexte

Un second audit (lecture du code, sondes sur la couche de données, parcours dans un navigateur, relecture des textes) a relevé une vingtaine de défauts. Le porteur du projet a demandé de tout corriger. Rien n'a été essayé contre le vrai Stripe ni le vrai Resend.

## Ce qui a changé

**Accès et essai gratuit**
- L'essai gratuit ne se rejoue plus en supprimant puis recréant son compte : les réponses d'un compte supprimé comptent pour la même adresse (empreinte `deleted:<sha256>` de l'adresse canonique).
- Un nouveau droit moniteur repousse de 30 jours les jours Divemaster encore à courir (accès Divemaster en cours, ou unité Divemaster en attente derrière un accès moniteur). Avant, ces jours étaient recouverts par le moniteur et perdus. Cela vaut aussi pour un candidat Divemaster qui achète le palier moniteur : la question ouverte n° 9 (différence ou achat complet) porte sur le prix et reste ouverte.

**Séances**
- Un entraînement arrêté en route vaut pour les questions répondues, partout : historique, page de résultat, clôture. Un examen blanc compte toujours les questions sans réponse comme fausses.
- Changer la bonne réponse d'une question recorrige les réponses déjà données et recalcule les scores des séances terminées. Choisir la réponse déjà bonne ne fait plus rien.

**Centres**
- Remboursement d'un lot : un `charge.refunded` émis avant un échec de remboursement et livré après est ignoré (colonne `center_orders.refund_failed_at`, migration 0009). L'échec est traité une seule fois, dans la même transaction que sa marque, et rend aussi les unités encore « en cours de remboursement ».
- Stripe ne répond pas à une demande de remboursement : le centre voit « en attente de confirmation », aucune invitation n'est annulée avant la confirmation, et l'admin peut rendre les unités au stock depuis la fiche du centre.
- Invitations annulées au passage d'une activation : e-mail au gérant et ligne au journal, comme la tâche de l'heure.
- Contestation gagnée sur un lot d'un centre fermé : le journal n'inscrit plus d'unités revenues.
- Rappels d'invitation et alertes d'expiration : retentés à l'heure suivante si l'envoi échoue. Les tâches des centres tournent même si le ménage échoue.
- Les noms de centre contenant « $ » ou « {…} » ne corrompent plus les e-mails ni les pages (`src/lib/fill.ts`).
- Second envoi du formulaire d'activation : « déjà activée » au lieu de « lien invalide ».
- Admin : la colonne « Achetées / activées » compte les mêmes lots des deux côtés.

**Examen blanc**
- Format unique décidé par le porteur du projet le 2026-12-09 : 50 questions, 60 minutes, seuil de 75 %, pour toutes les fédérations. Les questions sont réparties à parts égales entre les domaines du format ; le reste de la division va aux premiers domaines (6 domaines : 9, 9, 8, 8, 8, 8 ; 7 domaines avec les standards : 8, 7, 7, 7, 7, 7, 7).
- `npm run db:reference` pose ce format sur tout niveau qui n'en a pas ou qui n'a qu'un format de démonstration. Un format réglé à la main dans l'admin n'est pas touché. Les formats ne sont plus marqués « démonstration » : l'examen blanc est donc servi en production.
- Les valeurs sont dans `src/lib/exam-format.ts`. Les formats fictifs de 12 à 21 questions sont retirés du seed.

**Langues**
- Les neuf langues sans interface restent accessibles par leur adresse, mais s'affichent pour ce qu'elles sont : de l'anglais, de gauche à droite, non indexé, avec un lien canonique vers `/en`. Le navigateur n'y est plus envoyé d'office.
- Balises canonical et hreflang sur toutes les pages ; titres propres pour les tarifs et le choix de la fédération ; pages privées ajoutées à `robots.txt`.
- Page 404 traduite.

**Textes**
- « 30 jours » partout, au lieu de « un mois » sur la page des tarifs.
- Singuliers (« 1 accès a été ajouté »), texte du point faible aligné sur la séance de 6 questions, retour de paiement d'une commande remboursée ou contestée, tableau de bord quand le quota gratuit est épuisé.
- Confidentialité : les trois cookies nécessaires, le rôle de Resend, l'adresse donnée par un centre et le partage de progression.
- Guide, FFESSM, d'après les MFT 2026 de `sources/` : niveaux E1 et E2 de l'Initiateur, âge et épreuves théoriques du GP-N4, prérequis du MF1.

**Admin**
- Un compte supprimé n'a plus de boutons « Débloquer » ni « +30 jours ». La recherche est gardée après une action. La conversion ne compte que les acheteurs dont le compte existe encore.

## Tests modifiés

- `tests/unit.test.ts` : le choix de la langue ne retient que les langues traduites.
- `scripts/e2e.mjs` : la page `/ar` est attendue en anglais, de gauche à droite, non indexée.
