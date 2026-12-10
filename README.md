# Okay Turtle

Préparation aux examens professionnels de plongée (Divemaster, moniteur) par QCM.
« Okay Turtle » est un nom de travail. Les specs sont dans [`docs/`](docs/README.md).

> Les questions, les noms de niveaux et les formats d'examen chargés par `npm run db:seed`
> sont des **données de démonstration**. Ils ne viennent d'aucun document source et ne doivent
> pas être mis en production.

## Démarrer en local

Prérequis : Node 22, Docker.

```bash
cp .env.example .env.local   # puis remplir (voir ci-dessous)
npm install
npm run db:up                # PostgreSQL de développement, sur 127.0.0.1:5433
npm run db:push              # crée les tables
npm run db:seed              # données de démonstration (efface la base de développement)
npm run dev                  # http://localhost:3000
```

Variables minimales de `.env.local` pour le développement : `POSTGRES_USER`, `POSTGRES_PASSWORD`,
`POSTGRES_DB`, `DATABASE_URL`, `APP_URL=http://localhost:3000`, `ADMIN_EMAILS`, `DEV_FAKE_PAYMENTS=1`.

- **Connexion.** Sans `RESEND_API_KEY`, le lien magique s'affiche dans la console du serveur de développement.
- **Admin.** Se connecter avec une adresse listée dans `ADMIN_EMAILS` ouvre `/admin`.
- **Paiement.** Sans clé Stripe et avec `DEV_FAKE_PAYMENTS=1`, l'achat est simulé. Ce mode est ignoré en production.

## Tests

```bash
npm test             # tests unitaires, dont la vérification des calculs des questions
npm run test:smoke   # couche de données : accès croisé, quota, correction, webhook, examen
npm run typecheck
npm run lint
node scripts/e2e.mjs <journal du serveur de dev> [dossier de captures]   # parcours complet dans un navigateur
npm run e2e:centers    # parcours de l'espace centre
npm run e2e:synergy    # parcours croisés : guide, e-mails, invitations, achat, retour, remboursement, fin d'accès
npm run e2e:security   # en-têtes, cookies, lien magique, énumération, admin, secrets, service worker
```

Les parcours demandent le serveur de développement lancé (`npm run dev`) et un Chromium pour Playwright
(`npx playwright install chromium`). `e2e:synergy` et `e2e:security` lisent les vrais e-mails dans
`.next/dev/logs/next-development.log`. La couverture du plan de test est tenue à jour dans
[`docs/16-plan-de-test.md`](docs/16-plan-de-test.md).

## Organisation du code

| Dossier | Rôle |
|---|---|
| `src/proxy.ts` | Langue dans l'URL et CSP avec nonce. Jamais un contrôle d'accès |
| `src/lib/dal/` | Couche d'accès aux données, `server-only`. Toute autorisation s'y fait |
| `src/lib/db/schema.ts` | Schéma PostgreSQL (Drizzle) |
| `src/app/actions.ts`, `src/app/admin/actions.ts` | Server Actions : validation Zod, puis authentification, puis autorisation |
| `src/app/[lang]/` | Pages candidat. Interface traduite en français et en anglais ; les neuf autres langues de l'URL affichent l'anglais, sans être indexées |
| `src/app/admin/` | Panneau d'admin (404 pour tout non-administrateur) |
| `src/app/api/stripe/webhook/` | Seul point qui débloque un accès payant |
| `src/lib/i18n/` | Langues et dictionnaires d'interface |
| `src/components/` | Mascotte, pictogrammes sur mesure, lecteur de questions |
| `scripts/` | Données de démonstration et tests d'intégration |
| `sources/` | Documents de référence. Ignoré par git, jamais servi, jamais copié dans l'image Docker |

## Production

Le site tourne sur un VPS partagé, à l'adresse `okayturtle.com`. `Dockerfile` et `docker-compose.yml` décrivent
l'application (publiée sur `127.0.0.1:3009` seulement), la tâche planifiée et PostgreSQL sur un réseau interne sans port publié.
Le nginx du serveur termine le HTTPS et relaie vers l'application : `deploy/nginx-okayturtle.conf`.

| Script, à lancer sur le serveur | Rôle |
|---|---|
| `./scripts/install.sh` | Première installation : `.env`, images, migrations, référentiel, certificat, vhost nginx, sauvegarde nocturne. Peut être relancé |
| `./scripts/update.sh` | Mise à jour : `git pull`, sauvegarde, reconstruction, migrations, redémarrage, contrôle |
| `./scripts/backup.sh` | Sauvegarde de la base dans `backups/` (14 gardées) |

La checklist de `docs/13-securite.md` est à cocher avant toute mise en ligne, et `docs/20-mise-en-production.md` décrit le passage en production pas à pas (banque de questions, migrations, validation, import).

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run check` | Typage, lint, tests unitaires et test d'intégration, d'un seul coup |
| `npm run db:reference` | Installe fédérations, domaines, niveaux et le format de l'examen blanc (50 questions, 60 minutes, seuil 75 %) sans rien effacer. À lancer une fois sur une base neuve, y compris en production |
| `npm run db:seed` | Efface tout et installe les données de démonstration. Refuse toute base non locale |
| `npm run questions:import -- lot.json` | Contrôle un lot de questions. Ajouter `--apply` pour l'importer en brouillon (format dans `docs/06-pipeline-questions.md`) |
| `node scripts/make-icons.mjs` | Régénère les icônes PNG à partir de `public/icons/icon.svg` |
| `./scripts/backup.sh` | Sauvegarde la base de production (à planifier sur le serveur, et à copier ailleurs) |

## Avant d'ouvrir les ventes

- Renseigner l'identité de l'éditeur (`LEGAL_*` dans `.env`). Sans elle, les pages légales affichent « à compléter » : rien ne bloque la vente.
- Faire relire les pages légales, puis poser `LEGAL_REVIEWED=1`.
- Dans Stripe, envoyer au webhook : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, `charge.dispute.created`.
- Importer et valider de vraies questions : celles de démonstration ne sont jamais servies en production.
- Lancer `npm run db:reference` pour poser le format de l'examen blanc (50 questions, 60 minutes, seuil 75 %). Il reste modifiable niveau par niveau dans l'admin.
