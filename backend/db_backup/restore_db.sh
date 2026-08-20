#!/usr/bin/env bash
# Lingua-script DB restore script
# Stellt die MongoDB-Sammlungen aus den JSON-Backups in diesem Ordner wieder her.
#
# Nutzung:
#   bash restore_db.sh
#
# Erwartet MONGO_URL und DB_NAME aus backend/.env (oder Umgebungsvariablen).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

if [ -f "$ENV_FILE" ]; then
  MONGO_URL="$(grep -E '^MONGO_URL=' "$ENV_FILE" | cut -d '=' -f2- | tr -d '"')"
  DB_NAME="$(grep -E '^DB_NAME=' "$ENV_FILE" | cut -d '=' -f2- | tr -d '"')"
fi

MONGO_URL="${MONGO_URL:-mongodb://localhost:27017}"
DB_NAME="${DB_NAME:-test_database}"

echo "Restoring into DB '$DB_NAME' at $MONGO_URL"

for f in "$SCRIPT_DIR"/*.json; do
  coll="$(basename "$f" .json)"
  echo "-> Importing collection: $coll"
  mongoimport --uri="$MONGO_URL/$DB_NAME" \
    --collection="$coll" \
    --file="$f" \
    --jsonArray \
    --mode=upsert \
    --upsertFields=_id
done

echo "Restore complete."
