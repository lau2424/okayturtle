# 024. Textes légaux en anglais seulement, droit bulgare, comptes inactifs effacés après trois ans

Date : 2026-12-10

## Contexte

Les pages légales étaient des projets en français et en anglais, avec le droit applicable et les durées de conservation laissés « à définir ». Le compte Stripe a « Managed Payments » activé par défaut : dans ce mode, Stripe devient le vendeur officiel et peut rembourser un client pendant 60 jours.

## Options envisagées

Conditions dans les onze langues ; français et anglais ; anglais seul. Stripe vendeur officiel ou la société. Compte gardé sans limite ou effacé après une période d'inactivité.

## Choix

- Les quatre textes (conditions, confidentialité, mentions légales, conditions des centres) sont publiés **en anglais seulement**, quelle que soit la langue de l'interface. La version anglaise est la seule qui engage.
- **Droit bulgare**, tribunaux de Sofia. Le consommateur garde les protections impératives de son pays de résidence.
- **La société vend**, pas Stripe : « Managed Payments » est à désactiver dans le tableau de bord Stripe. Prix TTC pour les candidats, hors taxe pour les centres, TVA calculée par Stripe Tax.
- **Rétractation** : renonciation expresse avant paiement, confirmée dans l'e-mail d'accès ouvert. Si une loi impérative accorde malgré tout la rétractation, le candidat paie au prorata des jours écoulés.
- **Conservation** : compte effacé après trois ans sans connexion, sans séance et sans accès en cours (`eraseInactiveAccounts`, tâche horaire) ; pièces comptables dix ans ; les autres durées sont celles du ménage (`maintenance.ts`).
- Hébergeur nommé : OVHcloud (France).

## Raison

Un seul texte à tenir à jour et à faire relire. Les durées annoncées sont celles que le code applique réellement.

## Réserves

- Textes non relus par un juriste : le bandeau « projet » reste tant que `LEGAL_REVIEWED` ne vaut pas 1.
- Certains pays (la France notamment) attendent des conditions dans la langue du consommateur : l'anglais seul y est plus fragile.
- Un accès en ligne de trente jours peut être qualifié de service numérique plutôt que de contenu numérique. La renonciation à la rétractation serait alors sans effet et le remboursement au prorata s'appliquerait.
- Les sauvegardes externes et la durée des journaux nginx ne sont pas encore fixées : la page Confidentialité dit « une courte période ».
