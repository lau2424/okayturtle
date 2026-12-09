# 05. Banque de questions

## Décisions

- **Format.** QCM uniquement, quatre propositions dont une seule correcte, une explication de la bonne réponse.
- **Volume au lancement.** 1 500 questions validées dans la langue de référence. Cible à confirmer après le lot pilote.
- **Langue de référence.** Anglais.
- **Contenu.** Théorie commune à toutes les fédérations, plus les questions propres à chaque fédération (standards).
- **Unités.** Métrique et impérial.

## Structure d'une question

| Champ | Description |
|---|---|
| `publicId` | Identifiant aléatoire, seul identifiant exposé |
| Énoncé | Dans la langue de référence |
| Propositions | Quatre, une seule correcte, ordre d'affichage mélangé |
| Explication | Pourquoi la bonne réponse est juste, et si utile pourquoi l'erreur la plus fréquente est fausse |
| Domaine | Un seul domaine principal |
| Difficulté | Trois niveaux (proposé) : connaissance, application, calcul ou cas pratique |
| Portée | Fédérations et niveaux concernés, liaison multiple |
| Source | Document et passage utilisés, non visibles du candidat |
| Sensibilité | Indique si la question touche à la sécurité |
| Type calcul | Si oui : paramètres, formule et variantes par système d'unités |
| Statut | Brouillon, relue, validée, retirée |
| Version | Toute modification après validation crée une nouvelle version |

## Domaines

Proposés par Marc, à confirmer à la lecture des documents sources :

| Domaine | Lié à la sécurité |
|---|---|
| Physique | Oui pour les calculs de pression et de gaz |
| Physiologie | Oui |
| Décompression et planification | Oui |
| Matériel | Partiellement |
| Environnement | Non |
| Techniques et organisation de la plongée | Partiellement |
| Standards de la fédération | Selon le sujet |

La liste définitive et son découpage par fédération viennent des fiches de `04-federations-et-niveaux.md`.

## Règles de rédaction

1. Formulation entièrement nouvelle. Aucun passage recopié, aucune question d'examen existante reprise.
2. Une question teste une seule connaissance.
3. Les mauvaises réponses sont plausibles et correspondent à des erreurs réelles de candidats.
4. Pas de « toutes les réponses » ni « aucune des réponses ». Pas de double négation.
5. Les quatre propositions ont une longueur et une forme comparables.
6. L'énoncé se comprend sans les propositions.
7. Les valeurs chiffrées portent toujours leur unité.
8. Une question propre à une fédération n'est reliée qu'à cette fédération.
9. Texte prêt à traduire : pas de jeu de mots, pas d'abréviation non définie dans le glossaire.

## Critères de qualité

- Exacte selon le document source, et vérifiée par script si elle contient un calcul.
- Une seule réponse défendable.
- Explication utile à quelqu'un qui s'est trompé.
- Ni doublon ni quasi-doublon d'une question existante, sauf les **reformulations voulues** (décision du porteur du projet, 2026-12-09) : une même connaissance peut être posée sous plusieurs angles, à condition que ces questions portent la même famille (`family`), pour qu'une séance n'en serve qu'une.
- Rattachée à au moins un couple fédération et niveau.

## Visibilité

Seules les questions au statut **validée** sont servies aux candidats. Une question signalée et jugée fausse est retirée immédiatement, dans toutes les langues.
