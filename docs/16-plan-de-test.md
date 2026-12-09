# 16. Plan de test

**Proposé par Sarah.** Les critères d'acceptation détaillés seront écrits avec chaque user story en phase 3.

## Stratégie

| Niveau | Objet | Outil proposé |
|---|---|---|
| Unitaire | Correction, calcul du score, seuils, tirage des questions, droits d'accès, calculs de plongée | Vitest |
| Intégration | Couche d'accès aux données, webhooks, sessions, limitation de fréquence, sur une vraie base PostgreSQL | Vitest et base de test |
| Parcours | Inscription, séance, examen blanc, paiement en mode test Stripe, admin | Playwright |
| Contenu | Contrôles de la chaîne de questions | Scripts de `06-pipeline-questions.md` |
| Manuel | Mise en page dans les onze langues, droite à gauche, petits écrans, connexion lente | Liste de contrôle |

Chaque règle de `13-securite.md` a au moins un test automatique qui échoue si la règle est violée.

## Tests de sécurité

| Règle | Test |
|---|---|
| Pas d'identifiant interne exposé | Parcours complet, puis recherche d'identifiants internes dans les réponses, les URL et les e-mails |
| Contrôle d'accès | L'utilisateur A demande chaque ressource de B par son `publicId` : refus |
| Admin | Un candidat appelle chaque action d'administration : refus |
| Réponses protégées | La réponse du serveur à l'affichage d'une question ne contient ni la bonne réponse ni l'explication |
| Chronomètre | Réponse envoyée après l'échéance : non comptée, quelle que soit l'heure du navigateur |
| Prix | Requête de paiement avec un montant ou un prix modifié : ignoré |
| Webhook | Signature absente ou fausse : rejet. Même événement deux fois : un seul droit créé. Événements dans le désordre : état final correct |
| Page de retour | Appel direct de la page de retour sans paiement : aucun accès |
| Lien magique | Deuxième usage : refus. Après expiration : refus. Jeton absent de la base en clair |
| Énumération | Inscription et connexion avec une adresse connue et inconnue : réponses et délais comparables |
| Fréquence | Dépassement sur chaque point limité : blocage |
| Session unique | Deuxième connexion : la première session est refusée |
| Cookies et en-têtes | Attributs des cookies et présence de chaque en-tête |
| Corrections de traduction | Texte contenant du HTML ou un script : affiché en texte brut dans l'admin |
| Secrets | Analyse du paquet envoyé au navigateur : aucun secret, aucune variable serveur |
| Service worker | Aucune réponse de question dans le cache du navigateur |

## Cas limites

**Séances et examens**
- Perte de réseau au milieu d'une question, double envoi de la même réponse.
- Deux onglets sur la même tentative.
- Examen blanc ouvert, navigateur fermé, retour après l'échéance.
- Banque insuffisante dans un domaine pour composer un examen.
- Question retirée ou modifiée pendant une tentative.
- Format d'examen modifié par l'admin pendant un examen en cours.
- Changement de fédération, de niveau, de langue ou d'unités en cours de séance.
- Quota gratuit atteint au milieu d'une séance.

**Accès et paiement**
- Accès qui expire pendant une séance ou un examen.
- Paiement réussi mais webhook en retard : affichage d'attente, puis accès.
- Paiement différé qui échoue.
- Double clic sur « payer », deux sessions de paiement pour le même utilisateur.
- Prolongation achetée avant la fin, et après la fin de l'accès.
- Achat du palier moniteur par un détenteur du palier Divemaster.
- Contestation de paiement : retrait de l'accès.

**Comptes**
- Deux demandes de lien magique rapprochées : seul le dernier lien fonctionne.
- Lien ouvert sur un autre appareil que celui de la demande.
- Adresse e-mail avec majuscules, espaces, alias.
- Suppression de compte avec un accès payant en cours.

**Langues et unités**
- Affichage de droite à gauche avec des nombres, des unités et des formules.
- Textes longs en allemand et en néerlandais dans les boutons.
- Traduction manquante pour une question : repli sur l'anglais avec mention, ou question exclue. À décider.
- Question de calcul : même question, deux systèmes d'unités, deux bonnes réponses distinctes et justes.
- Séparateur décimal selon la langue.

**Contenu**
- Calcul dont une mauvaise réponse est numériquement juste dans l'autre système d'unités.
- Deux questions identiques rattachées à des fédérations différentes.

## Couverture actuelle

Relevée le 2026-12-09, en relisant chaque script. « Partiel » : une partie du cas est vérifiée, le reste est écrit à côté.

### Les suites

| Commande | Niveau | Contenu |
|---|---|---|
| `npm test` | Unitaire | Score, langues, questions de démonstration et leurs calculs, adresses, fenêtres d'accès, lots des centres, invitations, guide (articles alignés en français et en anglais, photos créditées, exemples chiffrés recalculés) |
| `npm run test:smoke` | Intégration | Couche de données des élèves et des centres sur la base de développement |
| `npm run e2e` | Parcours | Élève : inscription, séance, quota, paiement simulé, examen blanc, export, arabe |
| `npm run e2e:centers` | Parcours | Centre : demande, validation, achat, invitations, élèves, partage, remboursement, réglages, fermeture, admin |
| `npm run e2e:synergy` | Parcours croisés | Guide → inscription → quota épuisé ; gérant inscrit par e-mail → alerte admin → validation par e-mail → achat → invitations par e-mail → activation (nouvelle adresse, puis compte existant via lien de connexion et retour sur l'invitation) → prolongation par e-mail → achat personnel après un accès offert → page de retour protégée → remboursement qui annule l'invitation en attente → fin de l'accès offert et retour au quota |
| `npm run e2e:security` | Sécurité | En-têtes, cookies, lien magique, énumération, fréquence des liens, pages d'admin, texte brut à l'admin, secrets dans le code du navigateur, service worker |

Les deux derniers lisent les **vrais e-mails** dans le journal du serveur de développement (`.next/dev/logs/next-development.log` par défaut) : aucun jeton n'y est fabriqué en base.

### Tests de sécurité

| Règle | Couverture | Où |
|---|---|---|
| Pas d'identifiant interne exposé | Partiel : vue de question et export vérifiés ; URL et e-mails pas encore analysés | smoke, e2e |
| Contrôle d'accès | Couvert | smoke, smoke-centers |
| Admin | Partiel : chaque page répond 404 à un candidat et à un visiteur ; les actions serveur d'admin appelées par un candidat ne sont pas testées | e2e:security |
| Réponses protégées | Couvert | smoke, e2e |
| Chronomètre | Couvert | smoke |
| Prix | Partiel : prix des lots fixé par le serveur ; pas de requête d'achat élève falsifiée | smoke-centers |
| Webhook | Couvert | smoke, smoke-centers |
| Page de retour | Couvert : commande d'un autre compte, commande inventée, visiteur | e2e:synergy |
| Lien magique | Couvert : usage unique, expiration, empreinte seule en base | e2e:synergy, e2e:security |
| Énumération | Couvert : même page, délais comparables | e2e:security |
| Fréquence | Partiel : séances par heure, liens par adresse ; pas la vérification des liens par IP ni les signalements | smoke, e2e:security |
| Session unique | Couvert | e2e:synergy |
| Cookies et en-têtes | Couvert en développement. L'attribut `Secure` n'est posé qu'en production : à vérifier en préproduction | e2e:security |
| Corrections de traduction | Couvert | e2e:security |
| Secrets | Couvert, mais seuls les secrets renseignés dans `.env.local` sont cherchés : à relancer avec un environnement complet | e2e:security |
| Service worker | Couvert | e2e:security |

### Cas limites

| Cas | Couverture |
|---|---|
| Double envoi de la même réponse | Couvert (smoke) |
| Perte de réseau au milieu d'une question | Non |
| Deux onglets sur la même tentative | Non |
| Examen fermé, retour après l'échéance | Partiel : réponse tardive refusée (smoke), pas de boucle (e2e) |
| Banque insuffisante pour composer un examen | Partiel : séance de standards refusée quand ils manquent (smoke) |
| Question retirée pendant une tentative | Couvert (smoke) |
| Format modifié par l'admin pendant un examen | Non |
| Changement de fédération, niveau, langue ou unités en cours de séance | Non |
| Quota atteint au milieu d'une séance | Couvert (smoke) |
| Accès qui expire pendant une séance ou un examen | Non (la fin d'accès entre deux séances est couverte par e2e:synergy) |
| Webhook en retard : page d'attente puis accès | Non |
| Paiement différé qui échoue | Couvert pour les centres (smoke-centers), partiel pour les élèves |
| Double clic sur « payer » | Non |
| Prolongation avant et après la fin | Couvert (unitaire) |
| Palier moniteur acheté pendant un Divemaster | Couvert (unitaire, smoke-centers, e2e:synergy) |
| Contestation de paiement | Couvert (smoke, smoke-centers) |
| Deux demandes de lien rapprochées | Non. **Écart à trancher** : ce plan dit « seul le dernier lien fonctionne », le code garde chaque lien valable jusqu'à son expiration (choix commenté dans `src/lib/dal/auth.ts`) |
| Lien ouvert sur un autre appareil | Couvert (e2e:synergy) |
| Adresse avec majuscules, espaces, alias | Couvert (unitaire, smoke) |
| Suppression d'un compte avec un accès payant en cours | Non (seul le refus pour un gérant de centre ouvert est testé) |
| Droite à gauche avec nombres et formules | Partiel : sens de la page vérifié, pas le rendu des formules |
| Textes longs en allemand et en néerlandais | Sans objet tant que ces langues ne sont pas traduites |
| Traduction manquante d'une question | Partiel : version anglaise de référence vérifiée (smoke) |
| Question de calcul en deux systèmes d'unités | Couvert (unitaire) |
| Séparateur décimal selon la langue | Non |
| Mauvaise réponse juste dans l'autre système d'unités | Partiel : aucune mauvaise réponse égale à la bonne (unitaire) |
| Deux questions identiques dans deux fédérations | Non |

## Conditions de sortie avant lancement

- Tous les tests de sécurité passent.
- La checklist de `13-securite.md` est entièrement cochée.
- Un parcours complet payé en mode réel avec un vrai moyen de paiement, puis vérifié dans l'admin.
- Une restauration de sauvegarde réussie.
