#!/bin/sh
# Sauvegarde de la base de production. À lancer sur le serveur, depuis le dossier du projet.
# Exemple de tâche planifiée (chaque nuit à 3 h) :
#   0 3 * * * cd /chemin/du/projet && ./scripts/backup.sh >> backups/backup.log 2>&1
# Le fichier reste sur le serveur : copie-le aussi ailleurs (autre machine ou stockage externe),
# sinon une panne du serveur emporte la base et ses sauvegardes.
set -eu
mkdir -p backups
chmod 700 backups
out="backups/okay-turtle-$(date -u +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' | gzip > "$out"
chmod 600 "$out"
# Garde les 14 dernières sauvegardes.
ls -1t backups/okay-turtle-*.sql.gz | tail -n +15 | xargs -r rm --
echo "Sauvegarde écrite : $out"
