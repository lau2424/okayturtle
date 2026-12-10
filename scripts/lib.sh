#!/usr/bin/env bash
# Fonctions communes à install.sh et update.sh. Ne se lance pas seul.

DOMAIN="okayturtle.com"

say()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m[attention] %s\033[0m\n' "$*" >&2; }
die()  { printf '\033[1;31m[erreur] %s\033[0m\n' "$*" >&2; exit 1; }

# Valeur d'une variable du fichier .env (vide si absente).
env_get() { grep -E "^$1=" .env 2>/dev/null | tail -n 1 | cut -d= -f2- || true; }

app_port() { local p; p="$(env_get APP_PORT)"; echo "${p:-3009}"; }

# Attend que l'application réponde sur son port local. Toute réponse sous 500 convient.
wait_for_app() {
  local port code i
  port="$(app_port)"
  for i in $(seq 1 30); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${port}/robots.txt" || true)"
    if [ "${code:-000}" -ge 200 ] && [ "${code:-000}" -lt 500 ]; then
      echo "L'application répond sur 127.0.0.1:${port} (HTTP ${code})."
      return 0
    fi
    sleep 2
  done
  docker compose logs --tail 40 app >&2 || true
  die "L'application ne répond pas sur 127.0.0.1:${port} après 60 s. Journaux ci-dessus."
}

# Construit les images, applique les migrations, puis (re)démarre les services.
# La base démarre d'abord ; l'ancienne application tourne pendant les migrations.
build_migrate_up() {
  say "Construction des images"
  docker compose --profile tools build app migrate
  say "Démarrage de la base"
  docker compose up -d db
  say "Migrations"
  docker compose --profile tools run --rm migrate
  say "Démarrage de l'application et de la tâche planifiée"
  docker compose up -d --remove-orphans
  wait_for_app
}
