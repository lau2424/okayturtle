# 18. Charte graphique

Document ajouté à la liste initiale, à la demande du porteur du projet.

## Ton

**Ludique mais crédible.** L'humour vit dans le nom, les messages, la mascotte et les illustrations. Les écrans de quiz et d'examen restent sobres et très lisibles : le candidat prépare un examen professionnel.

Le site doit se distinguer : pas de bibliothèque d'icônes standard (Lucide et équivalents), pas d'apparence de gabarit.

## Couleurs

Palette fournie par le porteur du projet.

| Nom | Hex | RVB | Rôle |
|---|---|---|---|
| Bleu marine foncé | `#213E6D` | 33, 62, 109 | Texte, en-têtes, navigation, **bonne réponse** |
| Bleu moyen | `#6491C9` | 100, 145, 201 | Liens, éléments interactifs secondaires, graphiques |
| Bleu ciel pastel | `#CBE0F4` | 203, 224, 244 | Fonds de cartes, états sélectionnés |
| Rouge terracotta | `#D25C46` | 210, 92, 70 | Bouton d'action principal, **mauvaise réponse** |
| Orange doux | `#F38B4D` | 243, 139, 77 | Accents, illustrations, badges |
| Pêche pastel | `#F8C8B1` | 248, 200, 177 | Fonds de mise en avant, fond de l'état « faux » |
| Crème / vanille | `#FBE9D8` | 251, 233, 216 | Fond général |

## Règles de lisibilité

- Le texte courant est en bleu marine sur crème ou sur blanc.
- Texte blanc sur terracotta : contraste d'environ 3,9 pour 1, calculé à la main, sous le seuil de 4,5 pour 1 du petit texte. Les libellés de bouton sont donc gras et de grande taille. À mesurer avec un outil lors des maquettes.
- L'orange doux ne porte jamais de texte.
- La couleur n'est jamais le seul signal.

## Correction des réponses

**Décidé :** bleu marine pour juste, terracotta pour faux.

Le terracotta a donc deux sens, action et erreur. Pour les distinguer :

- chaque correction porte une icône et un libellé explicite, « Correct » ou « Incorrect » ;
- l'état « faux » est un contour terracotta sur fond pêche, jamais un bloc plein ;
- un bouton d'action est toujours un bloc plein terracotta avec un verbe.

## Typographie

- **Titres :** police arrondie et amicale.
- **Texte :** police neutre, très lisible sur petit écran.
- **Japonais, chinois, coréen, arabe :** police système de l'appareil.
- Polices hébergées sur notre serveur, sans appel à un service tiers.
- Le choix précis des deux polices reste à faire, avec vérification de leur licence.

## Mascotte

- **Une tortue.**
- Poses au lancement : accueil, réussite, échec, écran vide, erreur.
- Elle n'apparaît pas pendant une question ni pendant un examen blanc.
- Style et nom à définir.

## Pictogrammes et illustrations

- Jeu de pictogrammes marins dessinés sur mesure, en SVG, dans la palette. Volume estimé : 25 à 30.
- Trait, épaisseur et arrondis cohérents avec la police de titres.
- Les icônes directionnelles s'inversent en arabe.

## Logo

À créer. Contraintes : lisible en très petit pour l'icône de la PWA, sans élément rappelant le logo d'une fédération.

## Hors périmètre

Mode sombre.

## Mise en œuvre

Les couleurs, espacements, rayons et tailles de texte sont définis une seule fois comme variables de thème, et tous les composants les utilisent.
