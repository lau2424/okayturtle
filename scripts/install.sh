#!/usr/bin/env bash
# Première installation d'Okay Turtle sur le VPS. Peut être relancé sans risque : chaque
# étape déjà faite est sautée.
#
#   git clone https://github.com/lau2424/okayturtle.git ~/okayturtle
#   cd ~/okayturtle && ./scripts/install.sh
#
# Le dossier doit rester sous /home : Docker est installé par snap et ne lit rien ailleurs.
# Le script demande sudo pour le certificat, nginx et rien d'autre.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

# --- 1. Outils -----------------------------------------------------------------------
say "Vérification des outils"
for cmd in docker nginx certbot curl openssl; do
  command -v "$cmd" >/dev/null || die "Commande introuvable : $cmd"
done
docker compose version >/dev/null || die "docker compose est indisponible."
docker ps >/dev/null || die "Cet utilisateur ne peut pas parler à Docker (essaie : sudo usermod -aG docker \$USER, puis reconnecte-toi)."

# --- 2. Fichier .env -----------------------------------------------------------------
if [ ! -f .env ]; then
  say "Création du fichier .env"
  umask 077
  sed \
    -e "s|^POSTGRES_USER=.*|POSTGRES_USER=okayturtle|" \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
    -e "s|^POSTGRES_DB=.*|POSTGRES_DB=okayturtle|" \
    -e "s|^APP_URL=.*|APP_URL=https://${DOMAIN}|" \
    -e "s|^CRON_SECRET=.*|CRON_SECRET=$(openssl rand -hex 32)|" \
    -e "s|^FREE_QUESTION_QUOTA=.*|FREE_QUESTION_QUOTA=20|" \
    -e "/^DATABASE_URL=/d" \
    -e "/^DEV_FAKE_PAYMENTS=/d" \
    .env.example > .env
  chmod 600 .env
  cat <<EOF

Le fichier .env vient d'être créé, avec le mot de passe de la base et le secret de la tâche
planifiée déjà tirés au hasard. Il reste à le remplir :

  nano .env

  ADMIN_EMAILS      ton adresse (obligatoire : c'est elle qui ouvre l'admin)
  RESEND_API_KEY    obligatoire en production, sinon aucun lien de connexion ne part
  EMAIL_FROM        une adresse d'un domaine vérifié chez Resend
  STRIPE_*          clés et prix Stripe (le paiement ne marche pas sans)
  LEGAL_*           identité de l'éditeur pour les pages légales

Puis relance : ./scripts/install.sh
EOF
  exit 0
fi
chmod 600 .env

for v in POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB APP_URL CRON_SECRET ADMIN_EMAILS; do
  [ -n "$(env_get "$v")" ] || die "$v est vide dans .env."
done
CRON_VALUE="$(env_get CRON_SECRET)"
[ "${#CRON_VALUE}" -ge 32 ] || die "CRON_SECRET doit faire 32 caractères au moins."
for v in RESEND_API_KEY EMAIL_FROM STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET; do
  [ -n "$(env_get "$v")" ] || warn "$v est vide dans .env : la fonction correspondante ne marchera pas."
done

# --- 3. Port local -------------------------------------------------------------------
PORT="$(app_port)"
if [ -z "$(docker compose ps -q app 2>/dev/null)" ] && ss -ltn | grep -q "127.0.0.1:${PORT} "; then
  die "Le port ${PORT} est déjà pris. Choisis-en un autre avec APP_PORT dans .env, puis relance."
fi

# --- 4. Application ------------------------------------------------------------------
build_migrate_up

say "Données de référence (fédérations, niveaux, domaines)"
docker compose --profile tools run --rm migrate npx tsx scripts/reference.ts

# --- 5. Certificat -------------------------------------------------------------------
if sudo test -d "/etc/letsencrypt/live/${DOMAIN}"; then
  say "Certificat déjà présent"
else
  say "Certificat Let's Encrypt pour ${DOMAIN} et www.${DOMAIN}"
  echo "Les deux noms doivent déjà pointer sur ce serveur (enregistrements DNS A, et AAAA s'il y en a)."
  sudo certbot certonly --nginx -d "${DOMAIN}" -d "www.${DOMAIN}" \
    --deploy-hook "systemctl reload nginx" \
    || die "Certificat non obtenu. Vérifie le DNS puis relance ./scripts/install.sh : l'application tourne déjà, seule l'étape nginx reste."
fi

# --- 6. nginx ------------------------------------------------------------------------
say "Vhost nginx"
AVAILABLE="/etc/nginx/sites-available/${DOMAIN}"
ENABLED="/etc/nginx/sites-enabled/${DOMAIN}"
[ -f "$AVAILABLE" ] && sudo cp "$AVAILABLE" "/tmp/${DOMAIN}.nginx.bak"
sed "s|127.0.0.1:3009|127.0.0.1:${PORT}|" deploy/nginx-okayturtle.conf | sudo tee "$AVAILABLE" >/dev/null
sudo ln -sfn "$AVAILABLE" "$ENABLED"
if ! sudo nginx -t; then
  # On ne laisse jamais une configuration cassée en place : les autres sites en dépendent.
  if [ -f "/tmp/${DOMAIN}.nginx.bak" ]; then sudo cp "/tmp/${DOMAIN}.nginx.bak" "$AVAILABLE"; else sudo rm -f "$ENABLED" "$AVAILABLE"; fi
  die "Configuration nginx refusée : le vhost a été retiré, les autres sites ne sont pas touchés."
fi
sudo systemctl reload nginx

# --- 7. Sauvegarde nocturne ----------------------------------------------------------
say "Sauvegarde nocturne de la base"
CRON_LINE="30 3 * * * cd $(pwd) && ./scripts/backup.sh >> backups/backup.log 2>&1"
mkdir -p backups && chmod 700 backups
if crontab -l 2>/dev/null | grep -qF "$(pwd) && ./scripts/backup.sh"; then
  echo "Déjà planifiée."
else
  { crontab -l 2>/dev/null || true; echo "$CRON_LINE"; } | crontab -
  echo "Planifiée chaque nuit à 3 h 30 (UTC), 14 sauvegardes gardées dans backups/."
fi

# --- 8. Contrôle final ---------------------------------------------------------------
say "Contrôle"
code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://${DOMAIN}/robots.txt" || true)"
if [ "$code" = "200" ]; then
  echo "https://${DOMAIN} répond."
else
  warn "https://${DOMAIN}/robots.txt a répondu « ${code:-rien} ». Regarde : sudo tail /var/log/nginx/error.log"
fi
cat <<EOF

Installation terminée. Il reste, à la main :
  - Stripe : un webhook vers https://${DOMAIN}/api/stripe/webhook (événements listés dans
    docs/20-mise-en-production.md), et son secret dans STRIPE_WEBHOOK_SECRET ;
  - la banque de questions : import décrit dans docs/20-mise-en-production.md, section 4 ;
  - copier backups/ ailleurs que sur ce serveur.
Mises à jour : ./scripts/update.sh
EOF
