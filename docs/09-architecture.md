# 09. Architecture

Documentations officielles consultées le 2026-12-08 : Next.js (guides sécurité des données, authentification, CSP, auto-hébergement, internationalisation, PWA, `proxy`), Stripe (Checkout, exécution des commandes, webhooks, idempotence, langues, Tax), Resend (Next.js, domaines, clés d'idempotence, limites, webhooks, règles d'usage, tarifs).

## Décidé

| Élément | Choix |
|---|---|
| Application | Next.js, App Router, TypeScript |
| Paiement | Stripe, page hébergée |
| E-mails transactionnels | Resend |
| Hébergement | Un VPS autogéré |
| Déploiement | Docker : l'application et PostgreSQL dans des conteneurs sur le même serveur |
| Sauvegardes | Chiffrées, automatiques, envoyées vers un stockage externe |
| Forme | Site web adapté au mobile, installable en PWA, en ligne uniquement |
| Connexion | Lien magique par e-mail, une session active par compte |

## Appliqué au premier développement

Voir la fiche de décision 017 pour les écarts : pas de next-intl (dictionnaires JSON selon le guide Next.js), lien magique écrit sur mesure, sortie `standalone` vérifiée dans Docker. Le tableau ci-dessous est la proposition d'origine.

## Proposé par Tom, à valider

| Élément | Proposition | Raison |
|---|---|---|
| Version de Next.js | Branche 16 | Version courante vue dans la documentation. Le fichier d'interception s'appelle désormais `proxy.ts`, `middleware` est déprécié |
| ORM | Drizzle | Léger, typé, migrations SQL lisibles |
| Validation des entrées | Zod | Un schéma par Server Action et par Route Handler |
| Sessions | Sessions en base, identifiant opaque dans un cookie | Nécessaire pour « une session active à la fois » et pour la révocation |
| Authentification | Lien magique écrit sur mesure, ou bibliothèque. **À trancher**, voir questions ouvertes | Le besoin est petit, mais une bibliothèque maintenue réduit le risque d'erreur |
| Internationalisation | next-intl, segment `[lang]` dans l'URL | Citée par la documentation Next.js, gère les pluriels et les formats |
| Proxy inverse | nginx du VPS, certificats par certbot | Le VPS héberge d'autres sites : son nginx tient déjà les ports 80 et 443 (décision 023) |
| Limitation de fréquence | Compteurs en base PostgreSQL | Un seul serveur, pas de service supplémentaire à maintenir |
| Service worker | Minimal, écrit à la main | Uniquement pour l'installation. Aucune mise en cache des questions ni des réponses |
| Tests | Vitest pour l'unitaire, Playwright pour les parcours | |

## Pratiques tirées de la documentation Next.js

- **Couche d'accès aux données** marquée `server-only`. Toute lecture et écriture y passe, avec vérification de la session et des droits sur la ressource.
- **Server Actions et Route Handlers** traités comme des points d'entrée publics : validation, authentification, autorisation, à chaque appel.
- **`proxy.ts`** sert seulement à la redirection de langue, au nonce CSP et à un contrôle rapide du cookie. Il n'est jamais la seule défense, et n'appelle pas la base.
- **Objets de transfert** : les composants serveur ne passent aux composants client que les champs à afficher.
- **Pas de contrôle d'accès dans les layouts** : il se fait dans la couche d'accès aux données.
- **CSP avec nonce**, générée dans `proxy.ts`. Conséquence documentée : rendu dynamique partout, pas de pages statiques. Acceptable ici, car presque toute l'application est personnalisée.
- **Autres en-têtes** dans `next.config` : HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, et `frame-ancestors` dans la CSP.
- **`sw.js`** servi sans cache.

## Auto-hébergement

- Proxy inverse devant Next.js : limites de taille, HTTPS, limitation de fréquence de premier niveau.
- Variables serveur lues à l'exécution, donc une seule image Docker pour tous les environnements. Les variables `NEXT_PUBLIC_` sont figées à la construction.
- Arrêt propre sur `SIGTERM`.
- Une seule instance au lancement : le cache par défaut suffit. Le passage à plusieurs instances demande un cache partagé et une clé de chiffrement des Server Actions commune.
- La documentation consultée ne détaille pas la construction de l'image Docker. **À vérifier avant de coder** : mode de sortie `standalone`.

## Schéma général

```
Navigateur (PWA)
      |  HTTPS
   nginx  ── limites, TLS
      |
   Next.js (conteneur)
      |── proxy.ts : langue, nonce CSP
      |── Composants serveur, Server Actions, Route Handlers
      |── Couche d'accès aux données (server-only)
      |         |
      |     PostgreSQL (conteneur, réseau interne uniquement)
      |
      |── Stripe : création de session Checkout, réception du webhook
      └── Resend : envoi des e-mails, réception du webhook de rebonds

Hors serveur : sauvegardes chiffrées, sources/ (poste du porteur du projet, jamais déployé)
```

## Stripe

- Checkout Sessions en mode `payment`, page hébergée, redirection `303` vers l'URL de session.
- Prix définis par des identifiants de prix choisis **côté serveur** à partir du palier demandé.
- `client_reference_id` porte le `publicId` de la commande.
- Accès débloqué par le webhook : `checkout.session.completed` et `checkout.session.async_payment_succeeded`, seulement si le paiement n'est pas `unpaid`.
- Signature vérifiée sur le corps brut de la requête. Événements dédoublonnés par leur identifiant, ordre non garanti.
- La page de retour affiche un état, elle ne débloque rien.
- Langue de la page transmise depuis l'URL de l'application.
- Stripe Tax : `automatic_tax`, à condition d'avoir déclaré les enregistrements fiscaux. Voir `12-juridique.md`.
- Stripe est proposé aux entreprises établies en Bulgarie d'après sa page de couverture. À confirmer à l'ouverture du compte.

## Resend

- Envoi depuis le serveur uniquement, avec le SDK officiel.
- Sous-domaine dédié aux e-mails transactionnels, SPF et DKIM vérifiés, DMARC en `p=none` puis durci.
- Clé d'idempotence sur chaque envoi (conservée 24 heures).
- Webhook de rebonds et de plaintes, signature vérifiée sur le corps brut.
- Limite par défaut : 10 requêtes par seconde.
- **Les envois à des adresses collectées sur le web sont interdits par les règles d'usage de Resend.** Voir `17-lancement.md`.

## Coûts

| Poste | Montant | Source |
|---|---|---|
| Resend, offre gratuite | 0 €, 3 000 e-mails par mois, **100 par jour** | Page de tarifs |
| Resend, offre Pro | 20 $ par mois, 50 000 e-mails | Page de tarifs |
| VPS | À chiffrer selon le fournisseur | Ouvert |
| Stockage des sauvegardes | À chiffrer | Ouvert |
| Stripe, frais par paiement | À relever sur la grille tarifaire pour la Bulgarie | Ouvert |
| Stripe Tax | À relever | Ouvert |
| Nom de domaine | À chiffrer | Ouvert |

La limite de 100 e-mails par jour de l'offre gratuite Resend peut bloquer les connexions par lien magique dès le lancement. L'offre Pro est à prévoir.
