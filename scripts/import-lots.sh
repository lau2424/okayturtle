#!/usr/bin/env bash
# Importe des lots de questions dans la base de production. Se lance sur le VPS.
# Depuis le poste de développement, « npm run lots:prod » (scripts/push-lots.sh) fait tout :
# copie des fichiers, contrôle, import, suppression des copies.
#
# À la main, sur le serveur, une fois les fichiers copiés hors du dossier de l'application :
#
#   cd ~/okayturtle && ./scripts/import-lots.sh ~/lots                        contrôle seul, rien n'est écrit
#   cd ~/okayturtle && ./scripts/import-lots.sh ~/lots --apply                sauvegarde la base, puis importe en brouillon
#   cd ~/okayturtle && ./scripts/import-lots.sh ~/lots --apply --validated    idem, directement en validé
#
# Tous les fichiers .json du dossier sont importés. Une question dont la clé est déjà en base est
# ignorée, quel que soit son statut : relancer le script n'ajoute que les questions absentes.
# En brouillon, une question n'est servie qu'après validation dans l'admin ; en validé, elle l'est tout de suite.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

# L'ordre compte : les familles des reformulations renvoient aux questions des lots précédents.
# Ces fichiers passent d'abord, dans cet ordre ; les autres suivent par ordre alphabétique.
FIRST=(pilote-01.json lot-01.json lot-02.json lot-03-reformulations.json)

DIR=""; APPLY=0; VALIDATED=0
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    --validated) VALIDATED=1 ;;
    -*) die "Option inconnue : $arg" ;;
    *) [ -z "$DIR" ] || die "Un seul dossier attendu."; DIR="$arg" ;;
  esac
done
[ -n "$DIR" ] || die "Usage : ./scripts/import-lots.sh dossier-des-lots [--apply] [--validated]"
[ -d "$DIR" ] || die "Dossier introuvable : $DIR"
DIR="$(cd "$DIR" && pwd)"

FILES=()
for f in "${FIRST[@]}"; do
  [ -f "$DIR/$f" ] && FILES+=("$f")
done
shopt -s nullglob
for path in "$DIR"/*.json; do
  f="$(basename "$path")"
  case " ${FIRST[*]} " in *" $f "*) continue ;; esac
  case "$f" in *[!A-Za-z0-9._-]*) die "Nom de fichier refusé (lettres, chiffres, point, tiret seulement) : $f" ;; esac
  FILES+=("$f")
done
shopt -u nullglob
[ "${#FILES[@]}" -gt 0 ] || die "Aucun fichier .json dans $DIR"

[ -f .env ] || die "Pas de fichier .env : lance d'abord ./scripts/install.sh"
[ -n "$(docker compose ps -q db 2>/dev/null)" ] || die "La base ne tourne pas : lance d'abord ./scripts/update.sh"

# L'image « migrate » contient les scripts et tsx. On la reconstruit pour qu'elle corresponde aux scripts
# du dépôt ; sans changement, le cache rend l'opération presque immédiate.
say "Préparation de l'image d'import"
docker compose --profile tools build -q migrate

import_file() {
  docker compose --profile tools run --rm -T -v "$DIR:/app/lots:ro" migrate \
    npx tsx scripts/import-questions.ts "lots/$1" "${@:2}"
}

count() {
  docker compose exec -T db sh -c 'psql -At -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"' sh "$1"
}

say "Contrôle de ${#FILES[@]} fichier(s) (rien n'est écrit)"
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
for f in "${FILES[@]}"; do
  echo "--- $f"
  import_file "$f" | tee -a "$log"
done
if grep -q '^REFUS ' "$log"; then
  die "Des questions sont refusées (lignes REFUS ci-dessus) : corrige les fichiers avant d'importer."
fi

if [ "$APPLY" = 0 ]; then
  say "Contrôle terminé : rien n'a été écrit. Ajoute --apply pour importer."
  exit 0
fi

before="$(count "select count(*) from questions where not is_mock")"

say "Sauvegarde de la base avant l'import"
./scripts/backup.sh

MODE=()
if [ "$VALIDATED" = 1 ]; then
  MODE=(--validated)
  say "Import en validé"
else
  say "Import en brouillon"
fi
for f in "${FILES[@]}"; do
  echo "--- $f"
  import_file "$f" --apply "${MODE[@]}"
done

say "Vérification"
total="$(count "select count(*) from questions where not is_mock")"
family="$(count "select count(*) from questions where not is_mock and family is not null")"
echo "Questions hors démonstration : ${total} (${before} avant l'import, $((total - before)) ajoutée(s))"
echo "Dont rattachées à une famille : ${family}"
echo "Par statut :"
count "select status || ' : ' || count(*) from questions where not is_mock group by status order by status"

say "Import terminé"
if [ "$VALIDATED" = 1 ]; then
  echo "Les questions ajoutées sont validées : elles sont servies dès maintenant."
else
  echo "Les questions ajoutées sont en brouillon : valide-les dans l'admin pour qu'elles soient servies."
fi
echo "La sauvegarde faite juste avant est dans backups/."
