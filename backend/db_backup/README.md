# Lingua-script — Datenbank-Backup

Dieser Ordner enthält ein Backup der MongoDB-Datenbank (`test_database`) für die
Versionierung auf GitHub.

## Inhalt

| Datei | Sammlung | Datensätze | Beschreibung |
|-------|----------|-----------|--------------|
| `translation_cache.json` | `translation_cache` | 21 | Zwischengespeicherte Wortübersetzungen |

## Backup neu erstellen

```bash
mongoexport --uri="mongodb://localhost:27017/test_database" \
  --collection=translation_cache \
  --out=backend/db_backup/translation_cache.json \
  --jsonArray
```

## Wiederherstellen

```bash
bash backend/db_backup/restore_db.sh
```

Das Skript liest `MONGO_URL` und `DB_NAME` aus `backend/.env` und importiert alle
`*.json`-Dateien dieses Ordners im Upsert-Modus (bestehende Datensätze werden
anhand von `_id` aktualisiert, keine Duplikate).

> Hinweis: Backup vom **2026-08-20** erstellt.
