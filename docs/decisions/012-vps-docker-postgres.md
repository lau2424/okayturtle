# 012. VPS autogéré, Docker et PostgreSQL

Date : 2026-12-08

## Contexte

L'hébergement et la base étaient à choisir.

## Options envisagées

Plateforme managée et PostgreSQL managé (recommandé) ; service tout-en-un ; VPS autogéré.

## Choix

Un VPS, l'application et PostgreSQL en conteneurs Docker, sauvegardes chiffrées externes.

## Raison

Décision du porteur du projet : coût fixe et contrôle. Contrepartie notée par Nadia : durcissement, mises à jour et tests de restauration à sa charge.
