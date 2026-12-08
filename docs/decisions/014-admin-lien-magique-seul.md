# 014. Panneau d'admin protégé par lien magique seul

Date : 2026-12-08

## Contexte

Le panneau donne accès à la banque, aux utilisateurs et aux ventes.

## Options envisagées

Lien magique et second facteur (recommandé) ; second facteur et restriction réseau ; lien magique seul.

## Choix

Lien magique seul.

## Raison

Décision du porteur du projet, contre l'avis de Nadia. Risque accepté. Atténuations : session courte, alerte à chaque connexion admin, journal, double authentification sur la boîte e-mail.
