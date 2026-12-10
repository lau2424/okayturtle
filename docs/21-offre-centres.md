# 21. Offre centres de plongée : lots d'accès

Spécification en cours de développement : voir « Avancement » en fin de document. Dernière mise à jour : 2026-12-09, après relecture face au code existant.

Voir la fiche [decisions/021-lots-acces-centres.md](decisions/021-lots-acces-centres.md).

## Résumé

Un centre de plongée ouvre un espace centre, achète des lots d'accès de 30 jours (1, 10, 30, 50 ou 100 unités), puis invite ses élèves par e-mail. L'élève active son accès depuis le lien reçu : c'est à ce moment qu'une unité est débitée du stock du centre et que ses 30 jours commencent. Avec l'accord de l'élève, le centre suit sa progression.

## Décidé

| Sujet | Décision |
|---|---|
| Unité | Une unité = un accès de 30 jours pour un élève, à un palier donné |
| Paliers | Lots Divemaster et lots moniteur, achetés séparément, chacun avec sa grille. Le palier moniteur inclut les niveaux Divemaster, comme pour les candidats |
| Tailles de lot | 1, 10, 30, 50, 100 unités |
| Prix | Dégressif, jusqu'à -40 % (grille ci-dessous) |
| Validité des unités | 12 mois après le paiement. Une unité non utilisée à cette date est perdue |
| Espace centre | Rattaché à un compte utilisateur ordinaire, celui du gérant. Pas de nouveau rôle. Le gérant peut aussi s'entraîner avec la même adresse |
| Validation | Le gérant crée l'espace centre une fois connecté, puis l'administrateur le valide. Pas d'achat avant validation |
| Accès à l'espace centre | Un seul compte gérant par centre |
| Envoi des invitations | Une ou plusieurs adresses à la fois, une par ligne |
| Débit | À l'activation par l'élève, jamais à l'envoi |
| Début des 30 jours | À l'activation, ou à la fin d'un accès en cours qui couvre déjà ce palier |
| Lien d'invitation | Valable 14 jours. Le centre peut le renvoyer ou l'annuler |
| Plafond | Les invitations en attente ne dépassent jamais le stock disponible du palier |
| Adresse déjà inscrite | Le lien d'invitation ne connecte pas. L'élève passe par un lien de connexion habituel (15 minutes), puis ajoute l'accès à son compte |
| Fédération et niveau | Préremplis par le centre. Appliqués d'office à un nouveau compte, proposés sans écraser à un compte existant |
| Langue de l'e-mail | Celle du compte du gérant par défaut, modifiable à chaque envoi |
| Suivi par le centre | Progression visible seulement avec l'accord de l'élève, donné par une case non cochée d'avance et retirable à tout moment. Pas de limite de durée tant que l'accord tient |
| Prolongation par le centre | Bouton « Prolonger » : débite une unité tout de suite et ajoute 30 jours, sans nouvel e-mail à activer |
| Mention du centre | « Offert par [centre] » dans l'e-mail d'invitation et sur la page Compte de l'élève |
| Achat par l'élève ensuite | Un élève dont l'accès est offert par un centre paie la prolongation au prix réduit, comme tout candidat qui a un accès en cours |
| Prix affichés | Hors taxe pour les centres (vente entre professionnels), toutes taxes comprises pour les élèves qui achètent eux-mêmes. Décidé le 2026-12-09 |
| Paiement | Stripe Checkout par carte, numéro de TVA collecté, facture Stripe envoyée automatiquement |
| Remboursement | Les unités jamais activées d'un lot sont remboursables dans les 14 jours après l'achat, au prix payé par unité. Unités bloquées pendant le remboursement, stock ajusté par le webhook |
| Tâches planifiées | Une tâche cron du serveur appelle chaque heure une route protégée par un secret |

## Grille de prix

Remise par rapport au prix public : 1 unité = prix public, 10 = -15 %, 30 = -25 %, 50 = -30 %, 100 = -40 %.

| Lot | Divemaster, par unité | Divemaster, total | Moniteur, par unité | Moniteur, total |
|---|---|---|---|---|
| 1 | 19,00 € | 19,00 € | 29,00 € | 29,00 € |
| 10 | 16,15 € | 161,50 € | 24,65 € | 246,50 € |
| 30 | 14,25 € | 427,50 € | 21,75 € | 652,50 € |
| 50 | 13,30 € | 665,00 € | 20,30 € | 1 015,00 € |
| 100 | 11,40 € | 1 140,00 € | 17,40 € | 1 740,00 € |

Le serveur calcule le prix à partir de cette grille (`src/lib/center-offers.ts`) et l'envoie à Stripe dans la session de paiement : aucun prix n'est à créer dans Stripe. Comme pour les candidats, le navigateur n'envoie que le palier et la taille du lot, jamais un prix.

Les prix de cette grille sont **hors taxe**. Les prix Stripe des lots sont créés « taxe en sus » ; ceux des candidats restent « taxe comprise ».

## Vocabulaire

| Terme | Sens |
|---|---|
| Lot | Un achat : un palier, une quantité, un prix unitaire, une date d'expiration |
| Stock | Unités payées, ni utilisées, ni remboursées ou en cours de remboursement, ni expirées, pour un palier |
| Disponible | Stock moins les invitations en attente et non expirées du même palier |
| Invitation | Un e-mail envoyé à un élève, avec un lien d'activation |
| Activation | Le geste de l'élève qui ajoute l'accès à son compte et débite une unité |

## Parcours du centre

| # | Écran | Contenu | Règles |
|---|---|---|---|
| C1 | Créer un espace centre | Nom du centre, pays, numéro de TVA facultatif, site web facultatif, acceptation des conditions centres | Réservé à un utilisateur connecté, qui se connecte d'abord par le lien magique habituel. Aucun message ne dit si une adresse a déjà un compte |
| C2 | En attente | « Ton espace centre est en cours de vérification » | Aucun achat ni invitation possible |
| C3 | Tableau de bord | Stock et disponible par palier, prochaines expirations, invitations en attente, élèves actifs | Bouton « Acheter des accès », bouton « Inviter des élèves » |
| C4 | Achat | Choix du palier, puis de la taille de lot, prix unitaire et total affichés | Redirection vers Stripe Checkout. Pas de case de renonciation : vente entre professionnels |
| C5 | Retour de paiement | « Paiement reçu, stock en cours de crédit » | Le stock vient du webhook, jamais de cette page |
| C6 | Inviter | Palier, fédération et niveau, langue de l'e-mail, adresses une par ligne | Contrôles décrits plus bas. Le résultat liste les adresses envoyées et celles refusées, avec la raison |
| C7 | Élèves | Une ligne par élève ou invitation : e-mail, palier, état, date d'envoi, date de fin d'accès, partage de progression | Actions : renvoyer, annuler (en attente), prolonger (activée) |
| C8 | Progression d'un élève | Scores par domaine, examens blancs, dernière activité, indicateur « prêt pour l'examen », niveau actuel de l'élève | Seulement si l'accord est actif. Sinon : « L'élève ne partage pas sa progression » |
| C9 | Achats et factures | Lots, quantité, utilisées, en cours de remboursement, restantes, date d'expiration, lien vers la facture Stripe | Bouton « Rembourser les unités inutilisées » pendant 14 jours |
| C10 | Réglages du centre | Nom affiché, langue par défaut des e-mails, fermeture de l'espace centre | Décidé le 2026-12-09 : le nouveau nom s'applique tout de suite, sans repasser en validation admin. L'ancien et le nouveau nom sont écrits au journal, visible sur la fiche du centre dans l'admin |

L'espace centre est accessible depuis le menu du compte du gérant. Après connexion, le gérant sans niveau choisi arrive sur son tableau de bord centre plutôt que sur l'écran de choix de la fédération.

États d'une invitation, affichés dans C7 : **en attente**, **activée**, **expirée**, **annulée**, **échec d'envoi**.

## Parcours de l'élève

| # | Écran | Contenu | Règles |
|---|---|---|---|
| E1 | E-mail d'invitation | « [Centre] t'offre 30 jours de préparation à l'examen [niveau] », bouton « Activer mon accès » | Lien valable 14 jours |
| E2 | Page d'invitation | Ce que le centre offre, palier, niveau, durée | Ouvrir la page ne débite rien et ne consomme pas le lien : les antivirus de messagerie ouvrent les liens tout seuls. L'activation est un bouton, comme pour la connexion |
| E3 | Activation, nouvelle adresse | Fédération et niveau préremplis, acceptation des conditions, case « Partager ma progression avec [centre] » non cochée, bouton « Activer » | Crée le compte confirmé, applique le niveau, débite l'unité, ouvre l'accès et la session |
| E4 | Activation, adresse déjà inscrite | « Cette adresse a déjà un compte. Reçois un lien de connexion pour ajouter l'accès. » | Envoie le lien magique habituel. Une fois connecté avec cette adresse, l'élève revient sur la page d'invitation : case de partage, proposition de niveau, bouton « Ajouter à mon compte » |
| E5 | Mauvais compte | « Cette invitation est destinée à une autre adresse. Déconnecte-toi pour l'utiliser. » | Si une session est ouverte avec une autre adresse, par exemple sur l'ordinateur du centre |
| E6 | Lien invalide | « Ce lien n'est plus valable. Demande à ton centre de te renvoyer une invitation » | Expiré, annulé, remplacé par un renvoi, centre suspendu, ou déjà activé (« Déjà activé, connecte-toi ») |
| E7 | Page Compte | « Accès offert par [centre] jusqu'au [date] », accès à venir s'il y en a, interrupteur de partage par centre | Retirer l'accord coupe la vue du centre immédiatement |

Après l'activation, l'élève suit le parcours candidat habituel (`08-parcours-ux.md`), à partir de l'écran de bienvenue s'il est nouveau.

## Règles métier

### Stock et lots

1. Un lot est crédité par le webhook Stripe, jamais par la page de retour.
2. Chaque lot garde sa quantité, son prix unitaire payé, ses unités utilisées, ses unités en cours de remboursement, ses unités remboursées et sa date d'expiration (paiement + 12 mois).
3. Une activation ou une prolongation prend l'unité dans le lot du bon palier **qui expire le plus tôt**.
4. Un lot expiré ne sert plus. Si le disponible d'un palier devient négatif à cause d'une expiration, les invitations en attente les plus récentes sont annulées jusqu'à revenir à zéro, et le centre reçoit un e-mail qui les liste.
5. E-mail au centre 30 jours avant l'expiration d'un lot qui a encore des unités.
6. Le disponible se calcule à partir des dates (expiration du lot, expiration de l'invitation), pas d'un état mis à jour par la tâche planifiée. Un retard de la tâche ne fausse donc jamais le plafond.

### Invitations

7. Avant l'envoi, le serveur nettoie la liste : adresses invalides et doublons retirés (comparaison sur l'adresse canonique), adresses ayant déjà une invitation en attente de ce centre retirées, adresse du gérant retirée.
8. Si le nombre d'adresses restantes dépasse le disponible du palier, **rien n'est envoyé** et l'écran indique combien d'unités manquent.
9. Le contrôle du disponible et la création des invitations se font dans une même transaction, avec verrou sur le centre, pour que deux envois simultanés ne dépassent pas le stock.
10. Les e-mails partent par lots (API d'envoi groupé de Resend, 100 au plus par appel), avec une clé d'idempotence par invitation. Une adresse dont l'envoi échoue passe en **échec d'envoi** : elle ne compte plus dans le disponible et le centre peut la renvoyer.
11. Le jeton d'invitation est aléatoire, stocké haché, dans sa propre table. Il n'utilise pas la table des liens magiques : une connexion annule tous les liens magiques en attente du compte.
12. **Renvoyer** crée un nouveau jeton, invalide l'ancien et repart pour 14 jours.
13. **Annuler** invalide le jeton et libère la place dans le disponible.
14. Un même élève peut être invité par deux centres différents. Chaque activation débite le centre concerné et ajoute 30 jours.

### Activation

15. Ouvrir le lien affiche la page d'invitation. Seul le bouton, envoyé en POST, active.
16. L'invitation est rattachée à l'adresse exacte, comme le compte. L'adresse canonique ne sert qu'au dédoublonnage de la règle 7.
17. **Nouvelle adresse** (aucun compte, ou un compte provisoire jamais confirmé) : le bouton crée ou confirme le compte, puis active. L'élève a prouvé qu'il reçoit les e-mails de cette adresse.
18. **Adresse déjà confirmée** : le lien d'invitation n'ouvre jamais de session. L'élève reçoit un lien magique habituel (15 minutes), se connecte, revient sur la page d'invitation et active depuis sa session. Un lien d'invitation transféré ou mal adressé ne donne donc pas accès à un compte existant.
19. L'activation depuis une session n'est acceptée que si l'adresse du compte connecté est celle de l'invitation.
20. Au moment d'activer, dans une seule transaction : vérifier que l'invitation est en attente et non expirée, que le centre est validé, et que le stock du palier est d'au moins une unité. Puis débiter le lot, créer le droit d'accès, marquer l'invitation activée, créer le lien centre-élève.
21. Si l'une de ces vérifications échoue, rien n'est débité et l'élève voit l'écran E6.
22. Adresses refusées à l'activation, sans débit : compte bloqué, adresse d'administrateur.
23. **Calcul des 30 jours.** Début = la plus tardive de ces dates : maintenant, la fin de l'accès en cours au même palier, et pour une unité Divemaster la fin de l'accès moniteur en cours. Fin = début + 30 jours. Une unité Divemaster offerte à un élève qui a déjà un accès moniteur commence donc à la fin de celui-ci au lieu d'être perdue. Une unité moniteur offerte à un élève qui a un accès Divemaster commence tout de suite. Dans ce cas, comme pour une prolongation moniteur faite pendant qu'une unité Divemaster attend derrière l'accès moniteur, les jours Divemaster encore à courir reculent de 30 jours : ils reprennent à la fin du moniteur au lieu d'être recouverts par lui (correction du 2026-12-09, décision 022).
24. Niveau : appliqué d'office à un nouveau compte. Pour un compte existant dont le niveau diffère, l'écran propose « Passer à ce niveau ? ». S'il n'est plus actif au moment de l'activation, l'élève choisit le sien.
25. Le lien est à usage unique. Une fois activé, il mène à l'écran E6 « Déjà activé, connecte-toi ».
26. Limite de fréquence propre à l'activation, par invitation et par adresse IP, plus large que celle de la connexion : une classe entière active souvent ses accès en même temps, sur le wifi du centre.

### Prolongation par le centre

27. Possible seulement pour un élève qui a activé une invitation de ce centre et dont le compte existe toujours et n'est pas bloqué.
28. Débite une unité du palier choisi tout de suite, calcule les 30 jours selon la règle 23 et envoie un e-mail d'information à l'élève. Aucun geste n'est demandé à l'élève.

### Partage de progression

29. L'accord est donné par centre, pas globalement. La date de l'accord et celle du retrait sont enregistrées.
30. Le centre voit la progression tant que l'accord est actif, même après la fin de l'accès offert. Il voit le niveau actuel de l'élève, qui peut avoir changé depuis l'invitation.
31. Retirer l'accord coupe la vue immédiatement. Le centre voit alors « L'élève ne partage pas sa progression » et l'état de l'invitation, rien d'autre.
32. Sans accord, le centre voit seulement : e-mail, palier, état de l'invitation, dates d'envoi, d'activation et de fin d'accès.
33. La suppression du compte élève retire tous ses liens avec les centres et masque son adresse dans les invitations. Le centre garde les lignes d'invitation, adresse masquée, pour la comptabilité de son stock.

### Remboursement et litiges

34. Pendant 14 jours après le paiement, le centre peut demander le remboursement des unités jamais utilisées d'un lot. Ces unités passent **en cours de remboursement** : elles sortent du stock, puis le serveur demande à Stripe un remboursement partiel (nombre × prix unitaire payé).
35. Si Stripe refuse, les unités reviennent au stock et le centre est prévenu.
36. Le webhook `charge.refunded` d'un lot calcule les unités remboursées à partir du montant remboursé cumulé. Il confirme les unités en cours, et retire du stock celles d'un remboursement fait à la main depuis le tableau de bord Stripe.
37. Les invitations en attente qui dépassent alors le disponible sont annulées, comme à la règle 4. L'écran l'annonce avant confirmation.
38. Un remboursement de lot ne touche jamais les accès déjà activés.
39. **Proposé :** une contestation de paiement sur un lot retire ses unités restantes, annule les invitations en attente au-delà du disponible et suspend le centre jusqu'à décision de l'admin. Les accès déjà activés restent ouverts : l'élève n'y est pour rien.

### Espace centre

40. Un centre en attente, refusé ou suspendu ne peut ni acheter, ni inviter, ni prolonger. Ses invitations en attente ne peuvent plus être activées. Les accès déjà ouverts restent valables.
41. Bloquer le compte du gérant suspend son centre.
42. Une adresse d'administrateur ne peut pas gérer un centre : sa session est courte et sa connexion mène à l'admin.
43. Le gérant ne peut pas supprimer son compte tant qu'il gère un centre. Il ferme d'abord l'espace centre, ce qui demande une confirmation explicite de la perte des unités restantes.

## Administration

| Écran | Contenu |
|---|---|
| Centres à valider | Nom, pays, adresse du gérant, TVA, site web, date. Actions : valider, refuser avec motif (e-mail au centre) |
| Liste des centres | Recherche, état, stock par palier, unités achetées et activées, chiffre d'affaires |
| Détail d'un centre | Lots, invitations, élèves, journal des mouvements d'unités. Actions : suspendre, réactiver, créditer des unités offertes avec motif |
| Ventes | Les lots apparaissent à part des achats candidats, et dans les totaux de chiffre d'affaires |

Chaque action d'administration sur un centre et chaque mouvement d'unités sont écrits dans `AuditLog`.

## E-mails

| E-mail | Destinataire | Quand |
|---|---|---|
| Espace centre validé ou refusé | Gérant | Décision admin |
| Facture | Gérant | Paiement, envoyée par Stripe |
| Invitation | Élève | Envoi ou renvoi par le centre |
| Rappel d'invitation | Élève | Une fois, 7 jours après l'envoi si l'invitation est toujours en attente. Le rappel porte un second lien : celui du premier e-mail reste valable |
| Accès ouvert | Élève | Activation d'une invitation. Annonce la date de fin et souhaite bonne chance pour l'examen ; tient lieu de bienvenue si l'invitation a créé le compte. Même e-mail pour un achat ou un accès offert par l'admin |
| Accès prolongé | Élève | Prolongation par le centre |
| Accès terminé | Élève | Tâche de l'heure, à la fin du dernier accès en cours (acheté ou offert), une fois par accès. Pas d'envoi si la fin date de plus de trois jours. Message de service, sans offre commerciale |
| Invitations annulées | Gérant | Expiration ou remboursement d'un lot (règles 4 et 37) |
| Remboursement refusé | Gérant | Règle 35 |
| Lot bientôt expiré | Gérant | 30 jours avant, s'il reste des unités |

Le nom du centre est inséré échappé dans les e-mails. Il a été vu par l'admin à la validation. Comme un renommage ne repasse pas en validation (C10), chaque changement de nom est écrit au journal et visible sur la fiche du centre : l'admin peut suspendre un centre qui prendrait un nom trompeur.

Aujourd'hui, les e-mails n'existent qu'en anglais et en français. Tant que les autres langues ne sont pas traduites (question 47), l'invitation dans une autre langue part en anglais.

## Tâches planifiées

Une tâche cron du serveur appelle chaque heure une route protégée par un secret (en-tête comparé en temps constant). Cette route :

- annule les invitations au-delà du disponible après une expiration de lot (règle 4) ;
- envoie les rappels d'invitation et les alertes d'expiration de lot, chacun une seule fois (date d'envoi enregistrée) ;
- lance aussi le ménage existant (`runMaintenance`), qui ne dépend alors plus du trafic.

## Modèle de données

**Proposé.** Les noms suivent `10-modele-de-donnees.md`.

| Entité | Champs principaux | Notes |
|---|---|---|
| `DiveCenter` | publicId, compte du gérant (unique), nom, pays, numéro de TVA, site web, langue des e-mails, état (en attente, validé, refusé, suspendu, fermé), validé le, motif | Créé seulement par un utilisateur connecté, donc confirmé |
| `CenterOrder` | publicId, centre, palier, taille du lot, prix unitaire, montant, devise, identifiants Stripe (session, paiement), état, payé le, expire le, unités utilisées, unités en cours de remboursement, unités remboursées, montant remboursé cumulé, alerte d'expiration envoyée le | Un lot. Créé avant la redirection vers Stripe, comme `Order` |
| `CenterInvitation` | publicId, centre, e-mail, e-mail canonique, palier, niveau, langue, hachage du jeton, expire le, état, envoyée le, rappel envoyé le, activée le, élève, lot débité | L'élève et le lot ne sont connus qu'à l'activation |
| `CenterStudent` | centre, élève, accord de partage le, retrait le | Unique par couple centre et élève. Suppression en cascade |
| `CenterUnitMovement` | centre, lot, type (crédit, activation, prolongation, remboursement demandé, remboursement confirmé, remboursement annulé, expiration, crédit offert), quantité signée, invitation, élève, acteur, date | Journal : la somme par lot doit égaler son état |
| `Entitlement` | + source (achat, centre, admin), lot de centre, invitation | `orderId` est déjà facultatif. L'accès offert à la main par l'admin existe déjà : sa source est « admin » |

Contraintes :

- `unités utilisées + en cours de remboursement + remboursées ≤ taille du lot`, vérifié en base.
- Un seul droit d'accès par invitation activée (contrainte unique), pour l'idempotence de l'activation.
- Toute nouvelle clé vers `users` doit laisser passer la purge des comptes jamais confirmés : soit elle ne pointe que vers des comptes confirmés, soit elle supprime en cascade.

## Sécurité

- Jetons d'invitation : aléatoires, hachés, usage unique, 14 jours. Ils ne valent jamais connexion à un compte déjà confirmé (règle 18).
- Activation en POST uniquement (règle 15).
- Limitation de fréquence sur l'envoi d'invitations, par centre et par heure (seuil à fixer, question 65), et sur l'activation (règle 26).
- Un centre ne voit que ses propres élèves. Chaque lecture de progression vérifie le lien centre-élève **et** l'accord actif, côté serveur.
- Aucune donnée de progression n'est envoyée au navigateur du centre sans accord, même masquée.
- Les écrans du centre n'exposent que des `publicId`.
- Route de la tâche planifiée protégée par un secret, hors de toute session.

## Juridique

- Conditions générales propres aux centres (vente entre professionnels) : objet, lots, validité de 12 mois, remboursement sous 14 jours des unités inutilisées, interdiction de revendre les unités, suspension.
- Page Confidentialité : le partage de progression avec un centre, sa base (consentement), son retrait.
- L'export des données personnelles inclut les liens de l'élève avec les centres et l'état de chaque accord, et pour un gérant, la fiche de son centre.
- Cette fonctionnalité revient en partie sur la décision 009 : le centre voit la progression de l'élève, avec son accord.

## Écarts avec le code existant

Relecture du 2026-12-09. Ce qu'il faudra changer dans le code actuel pour que la spec tienne.

| Code | Constat | À faire |
|---|---|---|
| `lib/dal/auth.ts`, `consumeMagicLink` | Le rôle est recalculé à chaque connexion (admin ou candidat) | Rien, puisque le centre n'est pas un rôle. Ne pas ajouter de rôle `center` |
| `lib/dal/auth.ts`, `consumeMagicLink` | Limite de 20 vérifications par IP et par 10 minutes | Ne pas la réutiliser pour l'activation (règle 26) |
| `app/actions.ts`, `verifyAction` | Après connexion, renvoie vers l'écran de bienvenue ou le tableau de bord candidat | Revenir sur la page d'invitation si la connexion vient de E4, et vers l'espace centre pour un gérant sans niveau |
| `lib/dal/billing.ts`, `fulfillOrder`, et `lib/dal/admin.ts`, `grantAccess` | Chacun calcule à sa façon la fenêtre d'accès, sans tenir compte du palier moniteur qui couvre le Divemaster | Une seule fonction de calcul (règle 23), utilisée par les achats, l'admin et les centres |
| `lib/dal/access.ts`, `getAccess` | Ne renvoie que l'accès en cours, sans son origine, et ignore un accès qui commence plus tard | Ajouter la source (« Offert par ») et l'accès à venir pour la page Compte |
| `lib/dal/billing.ts`, `handleStripeEvent` | Retrouve la commande par `client_reference_id` dans `orders` seulement. `charge.refunded` ne traite que le remboursement total | Distinguer les lots par une métadonnée de la session Stripe. Pour un lot, traiter aussi le remboursement partiel (règle 36) |
| `lib/dal/billing.ts`, `createCheckout` | Paiement unique, adresse du client, taxe automatique en option | Pour les lots : création de facture, collecte du numéro de TVA et de l'adresse de facturation. La facturation Stripe a un coût par facture, à vérifier |
| `app/actions.ts`, `checkoutAction` | Exige la case de renonciation au droit de rétractation | Pas pour un centre : vente entre professionnels |
| `app/actions.ts`, `deleteAccountAction` | La suppression rend le compte anonyme par mise à jour, sans supprimer la ligne : les suppressions en cascade ne se déclenchent pas | Supprimer à la main les liens centre-élève, masquer l'adresse dans les invitations, refuser si le compte gère un centre (règles 33 et 43) |
| `app/api/account/export/route.ts` | Exporte compte, profil, accès, commandes, séances, signalements | Ajouter les liens avec les centres, les accords et la fiche du centre |
| `lib/maintenance.ts` | Purge les comptes jamais confirmés sans commande. Déclenchée au plus une fois par heure par le trafic | Vérifier que les nouvelles clés ne bloquent pas la purge. Appeler le ménage depuis la tâche planifiée |
| `lib/email.ts` | Un seul gabarit (lien de connexion), en anglais et en français, un e-mail par appel | Gabarits d'invitation et d'information. Envoi groupé avec idempotence (règle 10) |
| `lib/dal/admin.ts`, `listSales` | Totaux calculés sur `orders` seulement | Ajouter les lots |
| `lib/dal/admin.ts`, `setUserBlocked` | Bloque le compte et ferme ses sessions | Suspendre aussi le centre du gérant (règle 41) |
| `lib/dal/catalog.ts`, `setUserLevel` | Accepte tout niveau actif, sans contrôle du palier | Rien à changer : un niveau hors palier retombe sur le quota gratuit, comme aujourd'hui |
| Tableau de bord, indicateur « prêt pour l'examen » | Calculé pour le niveau actuel de l'élève | Le réutiliser pour l'écran C8 plutôt que le recalculer |
| Serveur | Aucune tâche planifiée | Cron et route protégée (section « Tâches planifiées ») |

## Indicateurs

| Indicateur | Définition |
|---|---|
| Centres | Inscrits, validés, acheteurs, par pays |
| Lots vendus | Par palier et par taille, chiffre d'affaires |
| Taux d'activation | Invitations activées sur invitations envoyées |
| Délai d'activation | Médiane entre l'envoi et l'activation |
| Unités perdues | Unités expirées sans usage, par mois |
| Rachat | Part des centres qui achètent un deuxième lot |
| Partage | Part des élèves de centre qui donnent leur accord |
| Conversion après accès offert | Part des élèves de centre qui achètent ensuite eux-mêmes une prolongation |

## Découpage de livraison

**Proposé.** Chaque étape est livrable et testable seule.

0. Préalables : fonction unique de calcul de la fenêtre d'accès, source des droits, tâche planifiée.
1. Espace centre : création, validation admin, tableau de bord vide.
2. Achat de lots : prix Stripe, Checkout, facture, webhook, crédit du stock, page des achats.
3. Invitations et activation : envoi, plafond, renvoi, annulation, e-mail, écrans E1 à E6.
4. Liste des élèves, prolongation, mention « Offert par », page Compte.
5. Partage de progression : accord, écran C8, export, suppression de compte.
6. Remboursement, expiration des lots, e-mails de rappel, indicateurs.

## Cas à tester

- Deux envois d'invitations simultanés qui dépasseraient ensemble le disponible : un seul passe.
- Deux clics simultanés sur le bouton d'activation : un seul débit.
- Ouverture de la page d'invitation par un antivirus de messagerie : rien n'est débité, le lien reste valable.
- Lien d'invitation ouvert pour une adresse déjà confirmée : aucune session ouverte sans lien magique.
- Session ouverte avec une autre adresse : activation refusée (E5).
- Compte provisoire jamais confirmé : l'activation le confirme et l'utilise.
- Activation quand le lot le plus ancien vient d'expirer : l'unité est prise dans le lot suivant.
- Activation d'un lien expiré, annulé, remplacé par un renvoi ou déjà utilisé : aucun débit.
- Unité Divemaster pour un élève qui a un accès moniteur en cours : l'accès commence à la fin du moniteur et s'affiche comme accès à venir.
- Unité moniteur pour un élève qui a un accès Divemaster en cours : l'accès commence tout de suite.
- Adresse bloquée ou d'administrateur : activation refusée, aucun débit.
- Vingt-cinq activations en dix minutes depuis la même adresse IP : toutes passent.
- Webhook reçu deux fois pour le même lot : crédit unique.
- Envoi groupé dont une adresse échoue : les autres partent, l'échec est visible et ne bloque pas le disponible.
- Remboursement refusé par Stripe : les unités reviennent au stock.
- Remboursement fait à la main dans Stripe : le stock est ajusté.
- Remboursement de lot avec invitations en attente au-delà du disponible.
- Contestation sur un lot dont une partie est activée.
- Retrait de l'accord : la page de progression du centre ne renvoie plus de données.
- Gérant bloqué : centre suspendu, liens en attente refusés, accès ouverts conservés.
- Suppression du compte élève : liens supprimés, adresse masquée dans les invitations.
- Suppression du compte d'un gérant : refusée tant que le centre est ouvert.
- Purge des comptes jamais confirmés avec les nouvelles tables en place : elle passe sans erreur.

## Points ouverts

| # | Question |
|---|---|
| 63 | Résolu le 2026-12-09 : prix hors taxe pour les centres. Reste le traitement de la TVA d'un centre hors Union européenne ou sans numéro de TVA (question 34) |
| 64 | Comptabilisation des unités prépayées et des unités perdues à l'expiration : à voir avec le comptable |
| 65 | Seuils de limitation de fréquence pour l'envoi d'invitations et pour l'activation |
| 66 | Résolu le 2026-12-09 : rappel envoyé une fois, 7 jours après l'envoi |
| 67 | Contestation de paiement sur un lot : règle 39 appliquée telle que proposée, à confirmer |
| 68 | Plusieurs membres par centre (instructeurs) : à prévoir dans une version suivante ou non |
| 69 | Prix des lots dans d'autres devises, si la question 10 aboutit à des prix locaux |
| 70 | Code ou lien de parrainage pour un élève de centre qui achète ensuite lui-même |

## Avancement

| Étape | État | Commit |
|---|---|---|
| 0. Préalables | Fait le 2026-12-09 : `openEntitlement` (calcul unique, verrou sur le compte), `entitlements.source`, route `/api/cron/hourly` et service `cron` | Étape 0 |
| 1. Espace centre | Fait le 2026-12-09 : demande (C1), attente, refus avec nouvelle demande, suspension, fermeture, tableau de bord vide (C3), admin `/admin/centers`, e-mails de décision, conditions des centres (`/legal/centers`), suppression de compte refusée au gérant, export. Pas encore fait : modification du nom par le gérant (C10) | Étape 1 |
| 2. Achat de lots | Fait le 2026-12-09 : page d'achat (C4), Stripe Checkout avec facture, numéro de TVA et adresse de facturation, webhook (crédit unique, idempotent), page de retour (C5), stock et achats sur le tableau de bord (C9 sans remboursement), facture Stripe, lots dans les ventes de l'admin. Remboursements et litiges des lots : étape 6, d'ici là ils ne retirent pas d'unités | Étape 2 |
| 3. Invitations et activation | Fait le 2026-12-09 : envoi groupé (C6, 100 adresses au plus, plafond = disponible sous verrou du centre), liste des invitations avec renvoi et annulation (C7 sans les élèves), e-mail d'invitation (E1, envoi groupé Resend en mode permissif), page d'invitation (E2 à E6), activation (compte créé ou confirmé, unité prise dans le lot qui expire le plus tôt, droit « centre », lien centre-élève avec accord de partage). Suppression de compte : lien et accord effacés, adresse des invitations activées masquée. Export : centres et origine des droits. Rappel d'invitation et annulations après expiration d'un lot : étape 6 | Étape 3 |
| 4. Élèves, prolongation, « Offert par » | Fait le 2026-12-09 : liste des élèves du centre (C7, partage affiché sans la progression), prolongation de 30 jours par le centre (règles 27 et 28, unité prise sur le disponible pour ne pas entamer les places réservées aux invitations, e-mail « Accès prolongé »), page Compte de l'élève (E7 : accès en cours et à venir avec leurs dates réelles, « offert par [centre] », accord de partage par centre, retrait immédiat). Limite de fréquence de l'activation (règle 26), oubliée à l'étape 3 | Étape 4 |
| 5. Partage de progression | Fait le 2026-12-09 : fiche de l'élève pour le centre (C8, `/center/students/[id]`) avec niveau actuel, dernière activité, indicateur « prêt pour l'examen » (même calcul que le tableau de bord de l'élève), scores par domaine du niveau et examens blancs. Lien centre-élève et accord vérifiés à chaque lecture : sans accord, aucune donnée de progression n'est lue, la fiche montre « L'élève ne partage pas sa progression » et l'état des invitations. Export : date de retrait de l'accord ajoutée | Étape 5 |
| 6. Remboursement, expiration, rappels, indicateurs | Fait le 2026-12-09 : remboursement des unités inutilisées pendant 14 jours (C9, écran de confirmation qui annonce les invitations annulées, remboursement partiel Stripe au prorata du montant payé taxe comprise, unités rendues au stock si Stripe refuse, invitations annulées seulement après l'accord de Stripe), webhook `charge.refunded` au montant cumulé (confirme les unités en cours, retire celles d'un remboursement fait à la main), contestation d'un lot (règle 39 : unités retirées, invitations en trop annulées, centre suspendu, accès ouverts conservés). Tâche de l'heure : expiration des lots (unités perdues au journal, invitations en trop annulées, e-mail au centre), rappel d'invitation à 7 jours avec second lien (migration `0008`), alerte 30 jours avant l'expiration d'un lot. Indicateurs dans l'admin (`/admin/centers/indicators`) | Étape 6 |
| Réglages du centre (C10) | Fait le 2026-12-09 : nom affiché et langue des e-mails, appliqués tout de suite, renommage écrit au journal | Étape 6 |
| Revue de l'offre centres | Faite le 2026-12-09. Argent et stock : un achat candidat remboursé fait reculer les droits empilés après lui ; montant d'un remboursement plafonné au reste non remboursé ; unités d'un remboursement cumulé arrondies vers le bas (un geste commercial partiel ne retire pas une unité entière) ; erreur réseau de Stripe : une nouvelle tentative avec la même clé, sinon les unités restent « en cours » et l'admin est prévenu au journal ; un remboursement confirmé puis annulé ne rend que les unités encore en cours ; remboursement échoué après coup (`charge.refund.updated`, `refund.failed`) : unités rendues ; contestation gagnée (`charge.dispute.closed`, ou bouton « Rétablir » de la fiche admin) : lot rétabli, centre toujours suspendu ; journal juste sur un lot expiré, contesté ou fermé ; centre suspendu : remboursement encore possible ; fermeture : invitations annulées et unités restantes inscrites comme perdues ; lot payé par un centre déjà fermé : alerte e-mail à l'admin pour un remboursement à la main ; activation : invitations en trop annulées d'abord (lot expiré avant le passage de la tâche). Invitations : 30 envois ou renvois par centre et par heure, 3 renvois par invitation et par jour, renvoi refusé si une autre invitation attend la même adresse, annulation réservée à un centre validé, niveau prérempli appliqué seulement s'il est toujours actif (unités de la fédération comprises), page d'invitation sans jeton ni session : rien n'est montré, lien de connexion seulement avec le jeton, activations simultanées d'une même nouvelle adresse, suppression de compte : toutes les invitations envoyées à l'adresse masquées et celles en attente annulées. Admin : mêmes définitions d'achat, de chiffre d'affaires et de rachat partout, stock nul pour un centre fermé, blocage d'un gérant : seul un centre validé est suspendu. Écrans : élèves avec un accès en cours sur le tableau de bord, « Accès offert terminé le », séparateurs traduits | Revue |
| Administration | Fait le 2026-12-09 : recherche dans la liste des centres, stock par palier, unités achetées et activées, chiffre d'affaires ; fiche d'un centre (`/admin/centers/[id]`) avec lots, élèves, invitations, journal des mouvements, historique, suspension et réactivation, unités offertes avec motif (lot à montant nul, jamais remboursable) | Étape 6 |

Tests : `npm run check` (dont `scripts/smoke-centers.ts`), et `npm run e2e:centers` avec le serveur de développement lancé (parcours dans un navigateur).
