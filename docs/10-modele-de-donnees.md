# 10. Modèle de données

**Proposé par Tom, à valider.** Les noms sont indicatifs.

## Règles communes

- Chaque entité exposée a un `id` interne, qui ne sort jamais du serveur, et un `publicId` aléatoire non devinable.
- Le `publicId` ne remplace pas le contrôle d'accès.
- Les jetons (lien magique, session) sont stockés hachés.
- Dates en UTC.

## Entités

### Référentiel

| Entité | Champs principaux | Notes |
|---|---|---|
| `Federation` | nom, code, pays, système d'unités par défaut, active | Nom seul, pas de logo |
| `Level` | fédération, nom exact, palier commercial (Divemaster ou moniteur), actif | |
| `Domain` | code, sensible sécurité | Libellés traduits à part |
| `ExamFormat` | niveau, durée, seuil global, nombre de propositions réel, source, date de vérification | Un par niveau, modifiable depuis l'admin |
| `ExamFormatDomain` | format, domaine, nombre de questions, seuil du domaine | Répartition par domaine |

### Banque de questions

| Entité | Champs principaux | Notes |
|---|---|---|
| `Question` | domaine, difficulté, sensible sécurité, type calcul, statut, version, référence de la source | La source n'est jamais envoyée au client |
| `QuestionVariant` | question, système d'unités, paramètres de calcul | Une variante pour les questions sans calcul, deux pour les calculs |
| `QuestionText` | variante, langue, énoncé, explication, statut de traduction | L'anglais est la référence |
| `Choice` | variante, position, correcte | Une seule correcte par variante |
| `ChoiceText` | proposition, langue, texte | |
| `QuestionScope` | question, niveau | Liaison multiple : une question sert plusieurs fédérations et niveaux |
| `SourceDocument` | titre, éditeur, langue, origine, droits, version | Registre de `12-juridique.md` |

### Utilisateurs et accès

| Entité | Champs principaux | Notes |
|---|---|---|
| `User` | e-mail, langue, unités, fédération et niveau choisis, rôle (candidat, admin), état | |
| `MagicLinkToken` | utilisateur, hachage, expiration, utilisé le | Usage unique |
| `Session` | utilisateur, hachage, expiration, créée le | Une seule active par utilisateur |
| `Order` | utilisateur, palier, type (achat, prolongation), montant, devise, identifiant de session Stripe, état | Créée avant la redirection vers Stripe |
| `Entitlement` | utilisateur, palier, début, fin, commande | L'accès payant est la présence d'un droit non expiré |
| `StripeEvent` | identifiant d'événement, type, traité le | Garantit l'idempotence du webhook |

### Activité

| Entité | Champs principaux | Notes |
|---|---|---|
| `Attempt` | utilisateur, niveau, type (séance, examen blanc, erreurs), taille, début, échéance serveur, fin, score | Le chronomètre est l'échéance stockée |
| `AttemptQuestion` | tentative, variante, ordre des propositions, réponse, juste, répondu le | La correction est calculée et stockée côté serveur |
| `Report` | utilisateur, question, langue, type (fond, traduction), commentaire, texte proposé, état | File d'attente de l'admin |
| `ShareSummary` | utilisateur, jeton haché, expiration, révoqué | Récapitulatif partageable |
| `AuditLog` | acteur, action, cible, date | Actions d'administration et événements de sécurité |
| `RateLimit` | clé, fenêtre, compteur | |

## Règles métier

1. Une question n'est servie que si elle est **validée**, que sa traduction dans la langue demandée est publiée, et qu'elle est rattachée au niveau du candidat.
2. Le compte gratuit a un quota de questions. Sa taille reste à décider.
3. Le palier moniteur donne accès aux niveaux du palier Divemaster.
4. Un droit d'accès dure un mois à partir du paiement confirmé par le webhook. Une prolongation s'ajoute à la fin du droit en cours.
5. Un examen blanc tire ses questions selon `ExamFormatDomain`. Si la banque ne contient pas assez de questions validées pour un domaine, l'examen blanc de ce niveau n'est pas proposé.
6. Le score d'un examen blanc est comparé au seuil du format en vigueur au moment de la tentative.
7. Une réponse arrivée après l'échéance du serveur n'est pas comptée.
8. Une question retirée est neutralisée dans les tentatives en cours, et reste visible dans l'historique passé avec une mention.
9. Modifier une question validée crée une nouvelle version et remet ses traductions en brouillon.
10. Une nouvelle connexion supprime la session précédente du même utilisateur.
11. La suppression d'un compte efface les données personnelles et rend anonymes les statistiques de réponses conservées.

## Points ouverts

- Quota du compte gratuit.
- Passage du palier Divemaster au palier moniteur en cours d'accès : prix et règle.
- Durée de conservation de l'historique après la fin d'accès.
