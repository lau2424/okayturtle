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

## Conditions de sortie avant lancement

- Tous les tests de sécurité passent.
- La checklist de `13-securite.md` est entièrement cochée.
- Un parcours complet payé en mode réel avec un vrai moyen de paiement, puis vérifié dans l'admin.
- Une restauration de sauvegarde réussie.
