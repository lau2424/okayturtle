# 07. Internationalisation

## Décisions

- **Onze langues au lancement :** anglais, français, espagnol, allemand, italien, portugais, néerlandais, japonais, chinois, coréen, arabe.
- **Langue de référence :** anglais. Toute traduction part de la version anglaise validée.
- **Méthode :** traduction par IA avec glossaire imposé, contrôles automatiques, pas de relecture humaine avant publication.
- **Garde-fous :** contrôles automatiques et bouton « traduction incorrecte ». La mention « traduction automatique » et l'accès à la version anglaise, d'abord retenus, ont été retirés de l'écran le 2026-12-08 à la demande du porteur du projet.
- **Unités :** métrique et impérial.
- **Langue dans l'URL**, par exemple `/fr/...`.

## Ce qui est localisé

Interface, questions et explications, e-mails, page de paiement Stripe, documents légaux, noms de domaines et de niveaux.

Stripe Checkout prend en charge les onze langues (vérifié dans la documentation Stripe le 2026-12-08). Son code `zh` correspond au chinois simplifié.

## Contraintes par langue (Yuki)

| Langue | Contrainte |
|---|---|
| Arabe | Écriture de droite à gauche : mise en page inversée, sens des icônes directionnelles, chiffres et unités à contrôler dans les énoncés |
| Chinois | Variante à choisir : simplifié, traditionnel ou les deux. **Ouvert** |
| Japonais, chinois, coréen | Polices système, pas de police de titres arrondie latine. Coupure des lignes différente |
| Portugais | Variante à choisir : Portugal, Brésil ou les deux. **Ouvert** |
| Espagnol | Variante Espagne ou Amérique latine. **Ouvert** |
| Allemand, néerlandais | Mots longs : les boutons et les cartes doivent supporter 30 à 40 % de texte en plus |
| Toutes | Formats de nombres : séparateur décimal différent selon la langue, à traiter dans l'affichage et non dans le texte |

## Traduction d'une question

1. La question anglaise est validée.
2. Traduction par IA, glossaire de la langue fourni en contrainte.
3. Contrôles automatiques :
   - termes du glossaire respectés ;
   - valeurs numériques et unités identiques à la source ;
   - retraduction vers l'anglais et comparaison du sens avec l'original ;
   - quatre propositions, même bonne réponse.
4. Statut propre à la traduction : brouillon, contrôlée, publiée, signalée.
5. Une modification de la version anglaise remet les traductions en brouillon.

## Bouton « traduction incorrecte »

- Disponible sur chaque question, dans toutes les langues sauf l'anglais.
- Le candidat peut proposer un texte corrigé.
- La proposition arrive dans la file d'attente de l'admin. Elle n'est jamais publiée automatiquement.
- Le texte proposé est traité comme un contenu non fiable : affiché en texte brut, longueur limitée, fréquence limitée par compte.
- Risque accepté : une erreur dans une langue que le porteur du projet ne lit pas peut rester en ligne tant qu'elle n'est pas signalée. La version anglaise fait foi.

## Unités

- Le système affiché suit la fédération et la région, avec un réglage modifiable par le candidat.
- Une question de calcul n'est pas convertie : elle existe en deux variantes, chacune avec des valeurs rondes et réalistes dans son système, recalculées et vérifiées par script.
- Les questions sans calcul qui citent une valeur affichent la valeur du système choisi.

## Glossaire

La terminologie plongée est fixée par langue dans `glossaire.md` **avant** de traduire. État actuel : amorce en anglais et en français. Les neuf autres langues sont à établir à partir des documents sources dans chaque langue, quand ils existent.
