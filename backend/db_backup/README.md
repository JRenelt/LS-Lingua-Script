# Lingua-script — Datenbank-Backup

Backup der MongoDB-Datenbank (`test_database`) für GitHub **und** zum Download.

## Dateien

| Datei | Inhalt |
|-------|--------|
| `translation_cache.json` | MongoDB-Export der Sammlung `translation_cache` (jsonArray) |
| `mysql_backup.sql` | MySQL-Struktur **und** Daten (Datenbank `lingua_script`, Tabelle `translation_cache`) |
| `restore_db.sh` | Stellt die MongoDB aus den `*.json`-Dateien wieder her (Upsert) |
| `generate_mysql.py` | Erzeugt `mysql_backup.sql` aus `translation_cache.json` neu |

## Download (aus der laufenden App)

Die App bietet Live-Backups über das **„Datei"-Menü** in der Symbolleiste:
- **DB-Backup herunterladen (MongoDB)** → JSON
- **MySQL-Struktur herunterladen (.sql)**

Oder direkt per URL (Backend, immer aktueller Stand):
- `GET {BACKEND_URL}/api/backup/mongodb` → `linguascript_mongodb_<stamp>.json`
- `GET {BACKEND_URL}/api/backup/mysql` → `linguascript_mysql_<stamp>.sql`

## Backup neu erstellen (Kommandozeile)

```bash
# MongoDB-Export
mongoexport --uri="mongodb://localhost:27017/test_database" \
  --collection=translation_cache \
  --out=backend/db_backup/translation_cache.json --jsonArray

# MySQL-Dump daraus erzeugen
python3 backend/db_backup/generate_mysql.py
```

## Wiederherstellen

```bash
# MongoDB
bash backend/db_backup/restore_db.sh

# MySQL
mysql -u <user> -p < backend/db_backup/mysql_backup.sql
```

## Struktur der MySQL-Tabelle

```sql
CREATE TABLE `translation_cache` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `cache_key` VARCHAR(255) NOT NULL,
  `word` VARCHAR(255) NOT NULL,
  `source_lang` VARCHAR(64) NOT NULL,
  `target_lang` VARCHAR(64) NOT NULL,
  `translations` JSON NOT NULL,
  `updated_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cache_key` (`cache_key`),
  KEY `idx_word` (`word`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

> Eine normalisierte Alternative (Optionen als Kindtabelle) ist im Kopf von
> `mysql_backup.sql` auskommentiert enthalten.
