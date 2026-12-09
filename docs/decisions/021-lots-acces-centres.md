# 021. Lots d'accès pour les centres de plongée

Date : 2026-12-09. Décidé par le porteur du projet, sur proposition de l'équipe. Fonctionnalité future, pas encore développée.

## Contexte

Les centres de plongée forment les candidats et peuvent acheter pour eux. Au MVP, seul le candidat achète (fiches 009 et 010).

## Options envisagées

Lots par palier, unité moniteur seule, unité universelle. Débit à l'envoi ou à l'activation. Inscription libre, validée par l'admin, ou créée par l'admin. Suivi des élèves : aucun, état seul, progression avec accord.

## Choix

- Le gérant, connecté avec un compte ordinaire, crée un espace centre que l'admin valide. Pas de nouveau rôle. Le centre achète ensuite des lots Divemaster ou moniteur de 1, 10, 30, 50 ou 100 unités, avec une remise jusqu'à -40 %.
- Une unité donne 30 jours d'accès. Elle est valable 12 mois après l'achat.
- Le centre invite ses élèves par e-mail. L'unité est débitée et les 30 jours commencent quand l'élève active son compte. Le lien vaut 14 jours. Les invitations en attente ne dépassent jamais le stock. Pour une adresse qui a déjà un compte, le lien d'invitation ne connecte pas : l'élève passe par le lien de connexion habituel de 15 minutes.
- Avec l'accord de l'élève, retirable à tout moment, le centre voit sa progression.
- Unités inutilisées remboursables dans les 14 jours.

Détail complet : `21-offre-centres.md`.

## Raison

Canal d'acquisition par les centres, qui touchent les candidats au moment où ils se préparent. Le débit à l'activation évite au centre de payer pour un e-mail perdu. La validation admin limite la revente d'accès à prix cassé.

## Effet sur les autres décisions

Revient en partie sur la fiche 009 : un centre suit la progression de ses élèves, avec leur accord. Le compte formateur individuel reste hors MVP.
