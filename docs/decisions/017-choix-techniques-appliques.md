# 017. Choix techniques appliqués au premier développement

Date : 2026-12-08

## Contexte

Le porteur du projet a donné le feu vert au développement (« lance la création du site si tu n'as pas de questions ») sans revenir sur les propositions de Tom dans `09-architecture.md` et `10-modele-de-donnees.md`.

## Options envisagées

Attendre une validation point par point ; appliquer les propositions et les signaler comme révisables.

## Choix

Les propositions ont été appliquées, avec trois écarts :

- **Internationalisation sans bibliothèque.** Segment `[lang]` et dictionnaires JSON, selon le guide officiel de Next.js, à la place de next-intl.
- **Lien magique écrit sur mesure**, sans bibliothèque d'authentification : deux tables, jetons hachés, usage unique, session unique.
- **Polices provisoires :** Fredoka pour les titres, Nunito Sans pour le texte, sous licence libre et hébergées par l'application.

Le reste suit la proposition : Next.js 16, Drizzle, Zod, sessions en base, limitation de fréquence dans PostgreSQL, Caddy, sortie `standalone` dans Docker, modèle de données de `10`.

Valeurs provisoires posées en configuration, à trancher : quota gratuit de 20 questions, session candidat de 30 jours, session admin de 2 heures, lien magique de 15 minutes, séances de 10, 20 ou 30 questions.

## Raison

Moins de dépendances à maintenir seul, et des règles de sécurité lisibles dans un petit volume de code. Tous ces choix restent révisables.
