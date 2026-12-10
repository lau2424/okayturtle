#!/usr/bin/env bash
# Importe les quatre lots de questions dans la base de production, dans l'ordre.
# Se lance sur le VPS. Les fichiers de lots/ ne sont ni dans git ni dans l'image : copie-les
# d'abord sur le serveur, hors du dossier de l'application, par exemple depuis le poste de développement :
#
#   ssh utilisateur@serveur 'mkdir -m 700 -p ~/lots'
#   scp lots/pilote-01.json lots/lot-01.json lots/lot-02.json lots/lot-03-reformulations.json utilisateur@serveur:~/lots/
#
# Puis, sur le serveur :
#
#   cd ~/okayturtle && ./scripts/import-lots.sh ~/lots            contrôle seul, rien n'est écrit
#   cd ~/okayturtle && ./scripts/import-lots.sh ~/lots --apply    sauvegarde la base, puis importe
#
# Les questions arrivent en brouillon : elles ne sont servies qu'après validation dans l'admin.
# Une clé déjà en base est ignorée : relancer le script ne crée pas de doublon.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

# L'ordre compte : les familles des reformulations renvoient aux questions des lots précédents.
FILES=(pilote-01.json lot-01.json lot-02.json lot-03-reformulations.json)
# Nombres attendus après l'import des quatre lots (docs/20-mise-en-production.md, section 4).
EXPECTED_TOTAL=5525
EXPECTED_FAMILY=3944

DIR=""; APPLY=0
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    -*) die "Option inconnue : $arg" ;;
    *) [ -z "$DIR" ] || die "Un seul dossier attendu."; DIR="$arg" ;;
  esac
done
[ -n "$DIR" ] || die "Usage : ./scripts/import-lots.sh dossier-des-lots [--apply]"
[ -d "$DIR" ] || die "Dossier introuvable : $DIR"
DIR="$(cd "$DIR" && pwd)"
for f in "${FILES[@]}"; do
  [ -f "$DIR/$f" ] || die "Fichier manquant : $DIR/$f"
done

[ -f .env ] || die "Pas de fichier .env : lance d'abord ./scripts/install.sh"
[ -n "$(docker compose ps -q db 2>/dev/null)" ] || die "La base ne tourne pas : lance d'abord ./scripts/update.sh"

# Lance scripts/import-questions.ts dans le conteneur « migrate », qui contient les scripts et tsx.
import_file() {
  docker compose --profile tools run --rm -T -v "$DIR:/app/lots:ro" migrate \
    npx tsx scripts/import-questions.ts "lots/$1" "${@:2}"
}

count() {
  docker compose exec -T db sh -c 'psql -At -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"' sh "$1"
}

say "Contrôle des quatre fichiers (rien n'est écrit)"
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

say "Sauvegarde de la base avant l'import"
./scripts/backup.sh

say "Import"
for f in "${FILES[@]}"; do
  echo "--- $f"
  import_file "$f" --apply
done

say "Vérification"
total="$(count "select count(*) from questions where not is_mock")"
family="$(count "select count(*) from questions where not is_mock and family is not null")"
echo "Questions hors démonstration : ${total} (attendu : ${EXPECTED_TOTAL})"
echo "Dont rattachées à une famille : ${family} (attendu : ${EXPECTED_FAMILY})"
echo "Par statut :"
count "select status || ' : ' || count(*) from questions where not is_mock group by status order by status"
if [ "$total" != "$EXPECTED_TOTAL" ] || [ "$family" != "$EXPECTED_FAMILY" ]; then
  warn "Les nombres ne correspondent pas à ceux attendus. La sauvegarde faite juste avant est dans backups/."
fi

say "Import terminé"
echo "Les questions sont en brouillon : valide-les dans l'admin pour qu'elles soient servies."
echo "Supprime ensuite les fichiers copiés sur le serveur : rm -r \"$DIR\""
