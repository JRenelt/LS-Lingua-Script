-- Lingua-script — MySQL-Struktur & Daten (aus MongoDB translation_cache)
-- Erzeugt: 2026-08-24 08:15:49 UTC
-- Datensaetze: 21

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS `lingua_script` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `lingua_script`;

-- ============================================================
-- Struktur: 1:1-Abbild des MongoDB-Dokuments (translations als JSON)
-- ============================================================
DROP TABLE IF EXISTS `translation_cache`;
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

INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('light|english|german','light','English','German','["Lampe", "Licht", "Leuchte"]','2026-08-17 10:20:59');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('old|english|german','old','English','German','["alte", "betagte", "ältere"]','2026-08-17 10:22:26');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('cachedword_test_xyz|english|german','cachedword_test_xyz','English','German','["zwischengespeichertesWort_Test_xyz", "Cachewort_Test_xyz", "imCachegespeichertesWort_Test_xyz"]','2026-08-17 10:24:04');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('the|english|german','the','English','German','["der", "die", "das"]','2026-08-17 10:24:38');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('light|english|german|openai','light','English','German','["Lampe", "Leuchte", "Licht"]','2026-08-20 05:33:10');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('house|english|german|libre','house','English','German','["haus"]','2026-08-20 05:34:12');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('cachedword_test_xyz|english|german|openai','cachedword_test_xyz','English','German','["zwischengespeichertes Wort Test xyz", "Cache-Wort-Test xyz", "gecachtes Wort Test xyz"]','2026-08-20 05:35:43');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('the|english|german|openai','the','English','German','["die", "der", "das"]','2026-08-20 05:37:37');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('old|english|german|libre','old','English','German','["alt"]','2026-08-20 05:37:44');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('old|english|german|openai','old','English','German','["alte", "betagte", "ältere"]','2026-08-20 05:46:21');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('guten|english|german|openai','guten','English','German','["guten", "angenehmen", "schönen"]','2026-08-20 05:58:19');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('winding|english|german|openai','winding','English','German','["gewundenen", "spiralförmigen", "sich windenden"]','2026-08-20 06:02:13');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('lamp|english|german|openai','lamp','English','German','["Lampe", "Leuchte", "Licht"]','2026-08-20 06:03:56');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('strong|english|german|openai','strong','English','German','["stabil", "fest", "robust"]','2026-08-20 06:05:00');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('would|english|german|openai','would','English','German','["wären", "würde", "läge bei"]','2026-08-20 06:06:29');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('000|english|german|openai','000','English','German','["000", "Tausend", "Nullen"]','2026-08-20 06:06:52');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('5|english|german|openai','5','English','German','["fünftausend", "5.000", "fünf Tausend"]','2026-08-20 06:06:57');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('summary|english|german|openai','summary','English','German','["Zusammenfassung", "Kurzfassung", "Übersicht"]','2026-08-20 06:11:19');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('compacted|english|german|openai','compacted','English','German','["verdichtet", "komprimiert", "zusammengefasst"]','2026-08-20 06:11:25');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('goals|english|german|openai','goals','English','German','["Ziele", "Absichten", "Vorhaben"]','2026-08-20 06:11:53');
INSERT INTO `translation_cache` (`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES ('decisions|english|german|openai','decisions','English','German','["Entscheidungen", "Beschlüsse", "Festlegungen"]','2026-08-20 06:11:59');

-- ============================================================
-- Alternative (normalisiert) — bei Bedarf statt JSON-Spalte nutzen:
-- CREATE TABLE `translation` (
--   `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
--   `cache_key` VARCHAR(255) NOT NULL UNIQUE,
--   `word` VARCHAR(255) NOT NULL,
--   `source_lang` VARCHAR(64) NOT NULL,
--   `target_lang` VARCHAR(64) NOT NULL,
--   `updated_at` DATETIME NULL,
--   PRIMARY KEY (`id`)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- CREATE TABLE `translation_option` (
--   `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
--   `translation_id` BIGINT UNSIGNED NOT NULL,
--   `position` INT NOT NULL,
--   `text` VARCHAR(255) NOT NULL,
--   PRIMARY KEY (`id`),
--   FOREIGN KEY (`translation_id`) REFERENCES `translation`(`id`) ON DELETE CASCADE
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
