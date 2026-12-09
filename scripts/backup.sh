#!/usr/bin/env bash
# Sauvegarde de la base de production. Planifiée chaque nuit par scripts/install.sh, et lancée
# par scripts/update.sh avant chaque mise à jour.
# Le fichier reste sur le serveur : copie-le aussi ailleurs (autre machine ou stockage externe),
# sinon une panne du serveur emporte la base et ses sauvegardes.
#
# Restaurer (efface la base actuelle) :
#   docker compose stop app cron
#   gunzip -c backups/okay-turtle-AAAAMMJJ-HHMMSS.sql.gz | docker compose exec -T db sh -c \
#     'psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE \"$POSTGRES_DB\" WITH (FORCE)" -c "CREATE DATABASE \"$POSTGRES_DB\"" && psql -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
#   docker compose up -d
set -euo pipefail
# cron ne connaît pas /snap/bin, où se trouve docker sur ce serveur.
PATH="$PATH:/snap/bin:/usr/local/bin"
cd "$(dirname "$0")/.."
mkdir -p backups
chmod 700 backups
umask 077
out="backups/okay-turtle-$(date -u +%Y%m%d-%H%M%S).sql.gz"
# Écrit d'abord à côté : une sauvegarde ratée ne remplace ni ne chasse une bonne.
if ! docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' | gzip > "$out.part"; then
  rm -f "$out.part"
  echo "$(date -u +%FT%TZ) Sauvegarde échouée." >&2
  exit 1
fi
mv "$out.part" "$out"
# Garde les 14 dernières sauvegardes.
ls -1t backups/okay-turtle-*.sql.gz | tail -n +15 | xargs -r rm --
echo "$(date -u +%FT%TZ) Sauvegarde écrite : $out ($(du -h "$out" | cut -f1))"
