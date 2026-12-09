# 06. Chaîne de production des questions

**Décidé :** la rédaction se fait dans les sessions Claude Code, par lots, à partir des PDF déposés dans `sources/`. La validation repose sur le porteur du projet, des scripts et un échantillonnage.

Aucune génération en masse avant le feu vert « on passe au code ». Le lot pilote fait partie de ce feu vert.

## Étapes

| # | Étape | Qui | Contrôle |
|---|---|---|---|
| 1 | Dépôt du document dans `sources/` | Porteur du projet | Dossier ignoré par git, jamais servi par l'application |
| 2 | Enregistrement du document | Claire | Origine et droits notés dans `12-juridique.md` avant toute utilisation |
| 3 | Découpage par domaine | Claude | Chaque passage reçoit une référence stable (document, page) |
| 4 | Rédaction d'un lot dans un domaine | Claude | Règles de `05-banque-de-questions.md`, référence du passage sur chaque question |
| 5 | Contrôles automatiques | Scripts | Voir ci-dessous |
| 6 | Relecture humaine | Porteur du projet | Intégrale sur les domaines sécurité, par échantillon sur le reste |
| 7 | Validation | Porteur du projet | Passage au statut validée, seul statut visible des candidats |
| 8 | Traduction | Claude | À partir de la version anglaise validée uniquement |
| 9 | Contrôles de traduction | Scripts | Voir `07-internationalisation.md` |
| 10 | Publication | Admin | Import en base |
| 11 | Vie de la question | Candidats, admin | Signalements, correction, nouvelle version |

## Contrôles automatiques (étape 5)

- **Structure.** Quatre propositions, une seule correcte, tous les champs présents.
- **Calculs.** Toute question chiffrée est recalculée par un script à partir de ses paramètres, dans les deux systèmes d'unités. Le script vérifie aussi qu'aucune mauvaise réponse n'est numériquement juste.
- **Doublons.** Comparaison avec toute la banque, détection des questions trop proches.
- **Copie.** Comparaison avec le passage source pour repérer les formulations reprises.
- **Longueur et forme.** Propositions de longueur comparable, pas de formule interdite.
- **Glossaire.** Les termes de plongée utilisés existent dans le glossaire.

## Relecture humaine (étape 6)

- **Domaines sécurité** (décompression, gaz, physiologie, calculs de pression) : chaque question est lue.
- **Autres domaines :** échantillon par lot. Taux proposé : 20 %. Si l'échantillon révèle plus d'une erreur de fond, le lot entier est relu.
- Le relecteur voit la question, l'explication et le passage source côte à côte.

## Lot pilote

Environ cinquante questions, réparties sur plusieurs domaines et incluant des calculs, relues intégralement par le porteur du projet. Il sert à régler le style, le niveau et les règles de rédaction avant le reste.

## Standards des fédérations

Les questions de standards suivent la même chaîne, avec deux règles en plus : chaque question porte la version et la date du document de standards utilisé, et une mise à jour de ce document déclenche la revue des questions qui en dépendent.

## Signalements (étape 11)

- **Erreur de fond.** La question passe en file d'attente admin. Si elle touche à la sécurité, elle est masquée jusqu'à décision.
- **Traduction incorrecte.** Le candidat peut proposer une correction. Elle n'est jamais publiée sans acceptation par l'admin.

## Format du fichier d'import

Un lot est un fichier JSON contenant un tableau de questions. Le fichier reste hors du dépôt, comme les sources.

```json
[
  {
    "key": "phys-0001",
    "domain": "physics",
    "safety": true,
    "calc": false,
    "difficulty": 2,
    "source": "nom-du-fichier.pdf, p. 12",
    "tiers": ["divemaster", "instructor"],
    "federations": ["padi", "ssi"],
    "variants": [
      {
        "units": "any",
        "texts": {
          "en": { "stem": "…", "choices": ["bonne réponse", "…", "…", "…"], "explanation": "…" },
          "fr": { "stem": "…", "choices": ["bonne réponse", "…", "…", "…"], "explanation": "…" }
        }
      }
    ]
  }
]
```

- `key` : identifiant stable de la question. Une clé déjà importée est ignorée.
- `family` : facultatif. Même valeur pour toutes les formulations d'une même connaissance. Une séance ne sert jamais deux questions de la même famille.
- `domain` : `physics`, `physiology`, `decompression`, `equipment`, `environment`, `skills` ou `standards`.
- `federations` : facultatif pour la théorie. Absent, la question fait partie du **tronc commun** et vaut pour toutes les fédérations des paliers cités. Obligatoire pour le domaine `standards`.
- `revision` : obligatoire pour le domaine `standards`. Année ou référence de la révision du document de standards, pour savoir quoi revoir à chaque mise à jour de la fédération.
- `variants` : une seule variante `any`, ou deux variantes `metric` et `imperial`. Une question de calcul existe toujours dans les deux systèmes.
- La **première** proposition est la bonne réponse. L'ordre est mélangé à l'affichage.
- Le texte anglais est obligatoire.

Les lots vivent dans `lots/`, dossier exclu de git et de l'image Docker : le dépôt est public et la banque n'y entre jamais. Un lot peut être produit par un script (`lots/pilote-01.build.mjs`) : les valeurs des questions de calcul y sont calculées, pas saisies.

Commandes : `npm run questions:import -- lot.json` contrôle le fichier sans rien écrire. Avec `--apply`, les questions sont créées en **brouillon** et ne sont servies qu'après validation dans l'admin.
