#!/usr/bin/env bash
# Envoie des lots de questions en production, depuis le poste de développement, en une commande :
# copie les fichiers sur le serveur, les contrôle, demande confirmation, importe, supprime les copies.
#
#   npm run lots:prod                             tous les fichiers lots/*.json
#   npm run lots:prod -- lots/lot-04.json         seulement ce ou ces fichiers
#   npm run lots:prod -- --check                  contrôle seul, rien n'est écrit
#   npm run lots:prod -- --draft                  importe en brouillon au lieu de validé
#   npm run lots:prod -- --yes                    sans demande de confirmation
#
# Une question déjà en base est ignorée, quel que soit son statut : seules les absentes sont ajoutées.
# Par défaut elles arrivent en « validé », donc servies tout de suite, sans relecture.
#
# Le serveur se désigne par DEPLOY_SSH (par exemple utilisateur@adresse), dans l'environnement ou dans
# .env.local. DEPLOY_DIR donne le dossier de l'application sur le serveur (par défaut : okayturtle).
# Le serveur doit être à jour (./scripts/update.sh) pour connaître les mêmes scripts que ce poste.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

local_env() { grep -E "^$1=" .env.local 2>/dev/null | tail -n 1 | cut -d= -f2- || true; }

TARGET="${DEPLOY_SSH:-$(local_env DEPLOY_SSH)}"
APP_DIR="${DEPLOY_DIR:-$(local_env DEPLOY_DIR)}"
APP_DIR="${APP_DIR:-okayturtle}"

CHECK=0; DRAFT=0; YES=0; FILES=()
for arg in "$@"; do
  case "$arg" in
    --check) CHECK=1 ;;
    --draft) DRAFT=1 ;;
    --yes) YES=1 ;;
    -*) die "Option inconnue : $arg" ;;
    *) FILES+=("$arg") ;;
  esac
done

[ -n "$TARGET" ] || die "Serveur inconnu : ajoute DEPLOY_SSH=utilisateur@adresse dans .env.local"

if [ "${#FILES[@]}" = 0 ]; then
  shopt -s nullglob
  FILES=(lots/*.json)
  shopt -u nullglob
fi
[ "${#FILES[@]}" -gt 0 ] || die "Aucun fichier à envoyer : rien dans lots/*.json"
for f in "${FILES[@]}"; do
  [ -f "$f" ] || die "Fichier introuvable : $f"
  case "$f" in *.json) ;; *) die "Fichier .json attendu : $f" ;; esac
done

# Dossier temporaire sur le serveur, hors de l'application, lisible par le seul utilisateur de déploiement.
REMOTE="lots-import-$(date +%Y%m%d-%H%M%S)"
cleanup() { ssh "$TARGET" "rm -rf -- \"\$HOME/$REMOTE\"" || warn "Copies à supprimer à la main sur le serveur : ~/$REMOTE"; }

say "Copie de ${#FILES[@]} fichier(s) vers $TARGET"
ssh "$TARGET" "mkdir -m 700 \"\$HOME/$REMOTE\""
trap cleanup EXIT
scp -q "${FILES[@]}" "$TARGET:$REMOTE/"

remote_import() { ssh "$TARGET" "cd \"\$HOME/$APP_DIR\" && ./scripts/import-lots.sh \"\$HOME/$REMOTE\" $*"; }

remote_import
[ "$CHECK" = 0 ] || exit 0

MODE="--validated"; LABEL="validé (servies tout de suite)"
if [ "$DRAFT" = 1 ]; then MODE=""; LABEL="brouillon"; fi

if [ "$YES" = 0 ]; then
  printf '\nImporter en production les questions absentes, en %s ? [o/N] ' "$LABEL"
  read -r answer
  case "$answer" in o|O|oui|Oui|y|Y) ;; *) echo "Abandon : rien n'a été écrit."; exit 0 ;; esac
fi

remote_import --apply $MODE
