# 11. Modèle économique

## Décidé

| Élément | Décision |
|---|---|
| Modèle | Paiement unique, sans abonnement ni prélèvement automatique |
| Durée d'accès | 30 jours |
| Palier Divemaster | 19 € |
| Palier moniteur | 29 €, niveaux Divemaster inclus |
| Fin d'accès | Prolongation de 30 jours à prix réduit, par paiement unique (au tarif normal tant qu'aucun prix réduit n'est configuré dans Stripe) |
| Essai | Compte gratuit avec un nombre limité de questions |
| Remboursement | Aucun. Renonciation expresse au droit de rétractation au moment de l'achat |
| Formateurs | Pas d'offre au MVP |
| Centres de plongée | Lots de 1 à 100 accès de 30 jours, prix dégressif jusqu'à -40 %. Développé, voir `21-offre-centres.md` |

## Remarque de Hugo, enregistrée

La fourchette de départ était de 30 à 50 €. À 19 € et 29 € pour un mois, la rentabilité demande du volume. Ces prix sont des prix de lancement, à revoir sur les chiffres réels. Remonter un prix est plus difficile que le baisser.

## À décider

- Prix de la prolongation, pour chaque palier.
- Taille du quota gratuit.
- Passage du palier Divemaster au palier moniteur : paiement de la différence, ou achat complet.
- Devises : euro seul, ou prix locaux.
- Code de réduction à diffuser par les formateurs : oui ou non, et de combien.

## Canaux d'acquisition

**Décidé :**

1. Les élèves du porteur du projet, actuels et anciens.
2. Son réseau de formateurs.
3. Les groupes et forums de plongée, par langue.
4. Le référencement et la publicité.

**En suspens :** la liste de 15 000 adresses de centres de plongée collectées sur le web. Elle ne peut pas être utilisée avec Resend et pose une question de conformité. Voir `12-juridique.md` et `17-lancement.md`.

## Indicateurs

Pensés pour le pilotage et pour un futur acheteur.

| Indicateur | Définition |
|---|---|
| Inscriptions | Comptes gratuits créés, par langue et par fédération |
| Activation | Part des inscrits qui terminent une première séance |
| Conversion | Part des inscrits qui achètent, par palier |
| Chiffre d'affaires | Par mois, par palier, par langue, par fédération |
| Taux de prolongation | Part des acheteurs qui prolongent |
| Montée de palier | Part des acheteurs Divemaster qui achètent ensuite le palier moniteur |
| Coût d'acquisition | Par canal, quand il y a dépense |
| Usage | Séances et examens blancs par acheteur |
| Qualité | Signalements pour mille questions servies, délai de traitement |
| Litiges | Contestations de paiement, demandes de remboursement |

Faute d'abonnement, il n'y a pas de revenu récurrent à présenter. Les chiffres qui en tiennent lieu sont le volume de nouveaux candidats par mois, la conversion et la prolongation.

## Coûts

Voir `09-architecture.md`. Les frais Stripe et la TVA sont à déduire du prix affiché : la marge par vente n'est pas encore calculée.
