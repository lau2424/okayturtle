# 019. Profil candidat et accord pour les e-mails

Date : 2026-12-08. Décidé par le porteur du projet.

## Décision

À la première connexion, un écran « Faisons connaissance » propose au candidat de renseigner son profil. Aucun champ n'est obligatoire : le formulaire se valide même vide. Il n'est proposé qu'une fois ; le profil reste modifiable depuis la page Compte.

Champs : prénom, tranche d'âge, pays, mois prévu de l'examen, nombre de plongées, objectif après l'examen, centre de formation ou formateur, façon dont il nous a connus.

L'objectif après l'examen est une proposition de l'équipe, ajoutée à la demande « fais des propositions » pour mieux cibler les clients.

Une case, jamais cochée d'avance, recueille l'accord pour recevoir des e-mails commerciaux. La date de l'accord est enregistrée. Le candidat le retire depuis la page Compte.

## Usage

- Admin, page Utilisateurs : profil visible, export CSV de toute la base ou des seules personnes ayant donné leur accord. Chaque export est inscrit au journal.
- Seules les personnes ayant donné leur accord peuvent recevoir des e-mails commerciaux.

## Réserves

- **Inès :** un écran de plus avant la première question.
- **Mise à jour du même jour, à la demande du porteur du projet :** le bouton « Passer » et la mention « tout est facultatif » sont retirés de l'écran, pour recueillir plus de réponses. Les champs restent facultatifs dans les faits. **Réserve de Claire :** le RGPD demande d'indiquer si une donnée est obligatoire ou non. La page Confidentialité le dit, l'écran ne le dit plus : c'est le point le plus fragile en cas de plainte.
- **Claire :** les données sont ajoutées à la page Confidentialité, à l'export personnel et à la suppression de compte. Tranche d'âge plutôt que date de naissance, pays plutôt que ville, pour rester proportionné.
- **Nadia :** le fichier CSV exporté sort du serveur. Il contient des adresses e-mail : à garder hors du dépôt et hors des outils partagés.
- L'envoi des e-mails commerciaux lui-même n'est pas développé, ni le lien de désinscription dans les messages.
