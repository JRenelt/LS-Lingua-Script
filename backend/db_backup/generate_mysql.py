#!/usr/bin/env python3
"""Erzeugt aus der MongoDB-Sammlung 'translation_cache' einen MySQL-Dump
(Struktur + Daten) unter backend/db_backup/mysql_backup.sql.

Nutzung: python3 backend/db_backup/generate_mysql.py
"""
import json
import os
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "translation_cache.json")
OUT = os.path.join(HERE, "mysql_backup.sql")


def esc(s: str) -> str:
    return s.replace("\\", "\\\\").replace("'", "''")


def to_dt(iso: str) -> str:
    if not iso:
        return "NULL"
    try:
        dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        dt = dt.astimezone(timezone.utc)
        return "'" + dt.strftime("%Y-%m-%d %H:%M:%S") + "'"
    except Exception:
        return "NULL"


def main():
    with open(SRC, "r", encoding="utf-8") as f:
        docs = json.load(f)

    lines = []
    lines.append("-- Lingua-script — MySQL-Struktur & Daten (aus MongoDB translation_cache)")
    lines.append(f"-- Erzeugt: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')} UTC")
    lines.append(f"-- Datensaetze: {len(docs)}")
    lines.append("")
    lines.append("SET NAMES utf8mb4;")
    lines.append("SET time_zone = '+00:00';")
    lines.append("")
    lines.append("CREATE DATABASE IF NOT EXISTS `lingua_script` "
                 "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
    lines.append("USE `lingua_script`;")
    lines.append("")
    lines.append("-- ============================================================")
    lines.append("-- Struktur: 1:1-Abbild des MongoDB-Dokuments (translations als JSON)")
    lines.append("-- ============================================================")
    lines.append("DROP TABLE IF EXISTS `translation_cache`;")
    lines.append("CREATE TABLE `translation_cache` (")
    lines.append("  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,")
    lines.append("  `cache_key` VARCHAR(255) NOT NULL,")
    lines.append("  `word` VARCHAR(255) NOT NULL,")
    lines.append("  `source_lang` VARCHAR(64) NOT NULL,")
    lines.append("  `target_lang` VARCHAR(64) NOT NULL,")
    lines.append("  `translations` JSON NOT NULL,")
    lines.append("  `updated_at` DATETIME NULL,")
    lines.append("  PRIMARY KEY (`id`),")
    lines.append("  UNIQUE KEY `uq_cache_key` (`cache_key`),")
    lines.append("  KEY `idx_word` (`word`)")
    lines.append(") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;")
    lines.append("")

    for d in docs:
        key = esc(d.get("key", ""))
        word = esc(d.get("word", ""))
        src = esc(d.get("source_lang", ""))
        tgt = esc(d.get("target_lang", ""))
        tr = json.dumps(d.get("translations", []), ensure_ascii=False)
        tr = esc(tr)
        upd = to_dt(d.get("updated_at", ""))
        lines.append(
            "INSERT INTO `translation_cache` "
            "(`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES "
            f"('{key}','{word}','{src}','{tgt}','{tr}',{upd});"
        )

    lines.append("")
    lines.append("-- ============================================================")
    lines.append("-- Alternative (normalisiert) — bei Bedarf statt JSON-Spalte nutzen:")
    lines.append("-- CREATE TABLE `translation` (")
    lines.append("--   `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,")
    lines.append("--   `cache_key` VARCHAR(255) NOT NULL UNIQUE,")
    lines.append("--   `word` VARCHAR(255) NOT NULL,")
    lines.append("--   `source_lang` VARCHAR(64) NOT NULL,")
    lines.append("--   `target_lang` VARCHAR(64) NOT NULL,")
    lines.append("--   `updated_at` DATETIME NULL,")
    lines.append("--   PRIMARY KEY (`id`)")
    lines.append("-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;")
    lines.append("-- CREATE TABLE `translation_option` (")
    lines.append("--   `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,")
    lines.append("--   `translation_id` BIGINT UNSIGNED NOT NULL,")
    lines.append("--   `position` INT NOT NULL,")
    lines.append("--   `text` VARCHAR(255) NOT NULL,")
    lines.append("--   PRIMARY KEY (`id`),")
    lines.append("--   FOREIGN KEY (`translation_id`) REFERENCES `translation`(`id`) ON DELETE CASCADE")
    lines.append("-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;")
    lines.append("")

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"MySQL-Dump geschrieben: {OUT} ({len(docs)} Datensaetze)")


if __name__ == "__main__":
    main()
