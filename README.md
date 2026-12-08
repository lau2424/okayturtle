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
```

`scripts/e2e.mjs` lit le lien magique dans le journal du serveur de développement
(par exemple `npm run dev > dev.log`) et demande un Chromium pour Playwright (`npx playwright install chromium`).

## Organisation du code

| Dossier | Rôle |
|---|---|
| `src/proxy.ts` | Langue dans l'URL et CSP avec nonce. Jamais un contrôle d'accès |
| `src/lib/dal/` | Couche d'accès aux données, `server-only`. Toute autorisation s'y fait |
| `src/lib/db/schema.ts` | Schéma PostgreSQL (Drizzle) |
| `src/app/actions.ts`, `src/app/admin/actions.ts` | Server Actions : validation Zod, puis authentification, puis autorisation |
| `src/app/[lang]/` | Pages candidat, dans les onze langues |
| `src/app/admin/` | Panneau d'admin (404 pour tout non-administrateur) |
| `src/app/api/stripe/webhook/` | Seul point qui débloque un accès payant |
| `src/lib/i18n/` | Langues et dictionnaires d'interface |
| `src/components/` | Mascotte, pictogrammes sur mesure, lecteur de questions |
| `scripts/` | Données de démonstration et tests d'intégration |
| `sources/` | Documents de référence. Ignoré par git, jamais servi, jamais copié dans l'image Docker |

## Production

`Dockerfile`, `docker-compose.yml` et `Caddyfile` décrivent le déploiement sur le VPS :
Caddy (HTTPS), l'application, PostgreSQL sur un réseau interne sans port publié.
Migrations : `docker compose run --rm migrate`.
La checklist de `docs/13-securite.md` est à cocher avant toute mise en ligne.
