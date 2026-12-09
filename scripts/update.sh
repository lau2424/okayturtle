#!/usr/bin/env bash
# Met à jour Okay Turtle sur le VPS : récupère le code, sauvegarde la base, reconstruit,
# applique les migrations, redémarre, vérifie.
#
#   cd ~/okayturtle && ./scripts/update.sh
#
# Options :
#   --no-pull     reconstruit le code déjà présent, sans git pull
#   --no-backup   saute la sauvegarde de la base (déconseillé)
#
# Retour arrière : git checkout <commit précédent> && ./scripts/update.sh --no-pull
# Les migrations ne se défont pas seules : si la mise à jour en contenait, restaure aussi
# la sauvegarde faite juste avant (backups/).
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

PULL=1; BACKUP=1
for arg in "$@"; do
  case "$arg" in
    --no-pull) PULL=0 ;;
    --no-backup) BACKUP=0 ;;
    *) die "Option inconnue : $arg" ;;
  esac
done

[ -f .env ] || die "Pas de fichier .env : lance d'abord ./scripts/install.sh"

BEFORE="$(git rev-parse --short HEAD)"
if [ "$PULL" = 1 ]; then
  say "Récupération du code"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || die "Des fichiers suivis ont été modifiés sur le serveur (git status). Annule-les ou utilise --no-pull."
  git pull --ff-only
fi
AFTER="$(git rev-parse --short HEAD)"
echo "Version : ${BEFORE} → ${AFTER}"

if [ "$BACKUP" = 1 ] && [ -n "$(docker compose ps -q db 2>/dev/null)" ]; then
  say "Sauvegarde de la base avant mise à jour"
  ./scripts/backup.sh
fi

build_migrate_up

# Le vhost nginx a changé dans le dépôt ? On le signale, sans y toucher : il faut sudo.
if ! diff -q <(sed "s|127.0.0.1:3009|127.0.0.1:$(app_port)|" deploy/nginx-okayturtle.conf) "/etc/nginx/sites-available/${DOMAIN}" >/dev/null 2>&1; then
  warn "Le vhost nginx installé diffère de deploy/nginx-okayturtle.conf : relance ./scripts/install.sh pour l'appliquer."
fi

say "Ménage"
# Seulement les anciennes images de ce projet, et le cache de construction de plus de 7 jours.
docker image prune -f --filter "label=com.docker.compose.project=okayturtle" >/dev/null || true
docker builder prune -f --filter "until=168h" >/dev/null || true

say "Mise à jour terminée (${AFTER})"
docker compose ps
