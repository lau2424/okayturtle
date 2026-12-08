# 13. Sécurité

La sécurité est conçue dès les specs. Nadia vérifie qu'aucune décision ne contredit ces règles et signale toute demande qui les affaiblit avant de l'appliquer.

## Ce qu'on protège

| Actif | Pourquoi |
|---|---|
| La banque de questions | Actif principal du produit |
| Les comptes et les données des candidats | Obligation légale et confiance |
| L'accès payant | Revenu |
| Les secrets | Leur fuite ouvre tout le reste |
| La réputation d'envoi d'e-mails | Sans e-mail, pas de connexion |
| Les documents sources | Ne doivent jamais être diffusés |

## Modèle de menaces

| Menace | Parade |
|---|---|
| Aspiration de la banque par un compte | Questions servies par petites séries, quotas, limitation de fréquence, détection, blocage |
| Lecture des réponses avant de répondre | Réponses et explications envoyées après soumission seulement |
| Triche au chronomètre ou au score | Échéance et correction calculées côté serveur |
| Accès aux données d'un autre utilisateur | `publicId` aléatoire et contrôle d'accès à chaque requête |
| Accès payant sans payer | Déblocage par webhook signé uniquement, prix fixé côté serveur |
| Rejeu ou doublon de webhook | Traitement idempotent par identifiant d'événement |
| Vol de session | Cookies `httpOnly`, `secure`, `sameSite`, session unique, expiration |
| Vol de lien magique | Usage unique, durée courte, haché en base |
| Envoi d'e-mails en masse à nos frais | Limitation de fréquence sur tout déclencheur d'e-mail |
| Découverte des adresses inscrites | Réponse identique que le compte existe ou non |
| Partage de compte | Une session active à la fois |
| Injection par les corrections de traduction | Texte brut, longueur limitée, jamais publié sans validation |
| Compromission du compte admin | Voir « Risque accepté » |
| Compromission du serveur | Durcissement du VPS, mises à jour, base non exposée, sauvegardes externes |
| Fuite de secret | Variables serveur uniquement, jamais dans le dépôt, les journaux ou les erreurs |

## Règles

### Identifiants publics

- Aucun identifiant interne dans une URL, une réponse d'API, un e-mail ou le code envoyé au navigateur.
- Un `publicId` aléatoire et non devinable par entité exposée. C'est le seul identifiant qui sort du serveur, y compris vers Stripe (`client_reference_id`).
- Chaque lecture et chaque écriture vérifie côté serveur que l'utilisateur connecté a le droit d'accéder à cette ressource précise.

### Secrets et jetons

- Les secrets vivent uniquement dans des variables d'environnement côté serveur.
- Aucun secret ne porte le préfixe `NEXT_PUBLIC_`, n'est importé dans un composant client, ni n'apparaît dans une réponse, un message d'erreur ou un journal.
- `.env*` et `sources/` sont dans `.gitignore` dès le premier commit. Un `.env.example` liste les noms sans les valeurs.
- Sessions par cookies `httpOnly`, `secure`, `sameSite`. Aucun jeton dans le `localStorage` ni dans une URL, hors lien à usage unique.
- Liens envoyés par e-mail : jeton à usage unique, durée courte, stocké haché.

### Banque de questions

- Jamais livrée en bloc. Servie par question ou petite série, à un utilisateur connecté et autorisé.
- Bonnes réponses et explications envoyées après la soumission.
- Correction et chronomètre calculés côté serveur.
- La référence du document source n'est jamais envoyée au client.
- Limitation de fréquence et détection des comptes qui aspirent : volume par heure et par jour, vitesse de réponse irréaliste, parcours systématique.
- Le service worker de la PWA ne met en cache ni les questions ni les réponses.

### Stripe

- Page de paiement hébergée par Stripe. Aucune donnée de carte sur notre serveur.
- Le prix est choisi côté serveur à partir du palier. Un montant ou un identifiant de prix venu du navigateur n'est jamais utilisé tel quel.
- Accès débloqué par le webhook, signature vérifiée sur le corps brut. La page de retour ne débloque rien.
- Webhooks idempotents : identifiant d'événement enregistré, traitement sûr en cas de doublon ou d'arrivée dans le désordre.

### Resend

- Envoi depuis le serveur uniquement.
- Limitation de fréquence par adresse et par IP sur tout point d'entrée qui déclenche un e-mail.
- Les réponses ne révèlent pas si une adresse possède un compte.
- Webhook de rebonds et de plaintes vérifié par signature.
- Aucune prospection depuis le domaine transactionnel.

### Next.js

- Chaque Server Action et chaque Route Handler : validation par schéma, puis authentification, puis autorisation.
- Couche d'accès aux données `server-only`. `proxy.ts` n'est jamais la seule défense.
- Les composants serveur ne transmettent aux composants client que les champs nécessaires.
- Limitation de fréquence sur la connexion, l'inscription et le paiement.
- En-têtes dès le premier déploiement : CSP avec nonce, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`.

### Administration

- Rôle admin vérifié côté serveur sur chaque action.
- Adresse du panneau non liée depuis le site.
- Session admin courte, e-mail d'alerte à chaque connexion admin, journal de toutes les actions.

### Serveur (VPS)

- Accès SSH par clé uniquement, pas de connexion root par mot de passe.
- Pare-feu : seuls les ports web et SSH sont ouverts. PostgreSQL n'est joignable que depuis le réseau interne des conteneurs.
- Mises à jour de sécurité automatiques du système, images Docker reconstruites régulièrement.
- Sauvegardes chiffrées, envoyées hors du serveur, **avec test de restauration**.
- Conteneurs sans privilèges superflus.

## Risque accepté

**Panneau d'admin protégé par lien magique seul, sans second facteur.** Décision du porteur du projet le 2026-12-08, contre la recommandation de Nadia. Conséquence : la sécurité du panneau, donc de toute la banque et des données des utilisateurs, repose sur celle de la boîte e-mail de l'admin. Mesures d'atténuation retenues : session courte, alerte à chaque connexion, journal. Condition demandée : double authentification activée sur la boîte e-mail.

## Secrets

| Secret | Usage | Où il vit |
|---|---|---|
| `DATABASE_URL` | Accès PostgreSQL | Variable d'environnement du conteneur applicatif |
| `SESSION_SECRET` | Signature ou chiffrement lié aux sessions | Idem |
| `STRIPE_SECRET_KEY` | API Stripe | Idem |
| `STRIPE_WEBHOOK_SECRET` | Vérification des webhooks Stripe | Idem |
| `RESEND_API_KEY` | Envoi des e-mails | Idem |
| `RESEND_WEBHOOK_SECRET` | Vérification des webhooks Resend | Idem |
| Mot de passe PostgreSQL | Base de données | Variable du conteneur de base |
| Clé de chiffrement des sauvegardes | Sauvegardes | Hors du serveur, copie hors ligne |
| Clé SSH de déploiement | Accès au VPS | Poste du porteur du projet |

Les noms sont indicatifs. Aucune clé de service d'IA n'est nécessaire en production : la génération se fait dans les sessions Claude Code.

## Checklist avant mise en production

- [ ] Aucun secret dans le dépôt ni dans son historique
- [ ] `.env.example` à jour, `.env*` et `sources/` ignorés
- [ ] Aucune variable `NEXT_PUBLIC_` ne contient de secret
- [ ] Clés Stripe et Resend de production distinctes de celles de test
- [ ] Webhook Stripe : signature vérifiée, rejeu sans effet, événement en double sans effet
- [ ] Accès payant impossible à obtenir par la page de retour
- [ ] Prix impossible à modifier depuis le navigateur
- [ ] Aucune réponse ni explication visible dans le trafic réseau avant soumission
- [ ] Aucun identifiant interne dans les URL, réponses, e-mails et sources de page
- [ ] Accès croisé testé : un candidat ne lit pas les données d'un autre
- [ ] Routes admin inaccessibles à un candidat
- [ ] Limitation de fréquence active : connexion, inscription, paiement, e-mails, questions, signalements
- [ ] Réponse identique pour une adresse inscrite ou non
- [ ] Cookies `httpOnly`, `secure`, `sameSite`
- [ ] Lien magique inutilisable deux fois et après expiration
- [ ] En-têtes de sécurité vérifiés sur le site en ligne
- [ ] Service worker sans cache de questions
- [ ] VPS durci, PostgreSQL non exposé
- [ ] Sauvegarde restaurée avec succès sur une machine de test
- [ ] SPF, DKIM et DMARC en place sur le domaine d'envoi
- [ ] Double authentification sur la boîte e-mail de l'admin, le compte Stripe, le compte Resend, le registraire et l'hébergeur
- [ ] Journal d'audit et alertes de connexion admin vérifiés
