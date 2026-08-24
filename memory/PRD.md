# Lingua-script — PRD

## Original Problem Statement
Cross-platform interactive vocabulary & translation study tool (PWA). Parse text word-by-word into a dynamic interlinear grid with an empty translation cell under each word. Support text/audio import, context-aware word translation via popup selection, unknown-word marking in pale red, local + server translation caching, TTS read-aloud, and auto-save. Branding based on moellerdienst.de (navy #0A2540, light blue #206095, bg #F8F9FA, pale red #FFC8C8), light/dark toggle.

## User Choices
- Translation engine: **OpenAI** (context-aware, gpt-5.4, Emergent Universal Key)
- Audio import: **OpenAI Whisper** (whisper-1)
- TTS: **Browser Web Speech API**
- Caching: **localStorage + MongoDB server cache**
- Auth: **None** (open single-user PWA)

## Architecture
- **Frontend**: React (CRA/craco), Tailwind + shadcn/ui, lucide-react, sonner. Single page `LinguaScript.jsx`. Fonts: Outfit (display), Inter (body), JetBrains Mono (translations).
- **Backend**: FastAPI, `/api/translate` (OpenAI via emergentintegrations LlmChat, MongoDB `translation_cache`), `/api/transcribe` (Whisper via OpenAISpeechToText).
- **DB**: MongoDB `translation_cache` keyed by word|source|target.

## User Personas
- Language learners / students studying texts word-by-word in context.
- Translators wanting quick contextual candidates and vocabulary export.

## Core Requirements (static)
- Interlinear word grid, alternating word/translation rows, responsive wrapping.
- Punctuation preserved in display, stripped for API translation.
- Click word = mark/unmark (pale red). Click cell = popover with candidates + custom input.
- Text import (clipboard, .txt, samples), audio import (mic + MP3/WAV), TTS read-aloud.
- Local + server translation caching. Auto-save workspace to localStorage.
- Light/dark theme, settings (langs, engine, voice, speed/pitch, font size, autosave).

## Implemented (2026-06 — v1 MVP, tested 100% backend + frontend)
- Interlinear grid parsing + rendering with dynamic column wrapping.
- Word marking in pale red with counters; search highlight; "marked only" filter.
- Context-aware translation popover (OpenAI) with best-match ordering + cached badge + custom input.
- MongoDB server cache + localStorage auto-save with restore on reload.
- Text import (clipboard/.txt/4 sample texts) and audio import (Whisper mic + file).
- Browser TTS with voice/rate/pitch controls; light/dark toggle; CSV vocabulary export; PWA manifest.

## Implemented (2026-06 — v1.1)
- Bilingual interface (Deutsch/English) with flag toggle in Settings, **default Deutsch**; full i18n across all components (`lib/i18n.js`, `hooks/useI18n.jsx`), persisted in localStorage.

## Implemented (2026-06 — v1.2 — tested 100% backend + frontend, iteration_2)
- **LS favicon** (`public/favicon.svg` + runtime injection in `index.js`) + PWA icon (`public/logo.png`).
- **Accessibility mode** toggle in Settings (high contrast, strong focus rings, legible cells; adds `.a11y-mode` to `<html>`).
- **Edit function** (`EditDialog.jsx`): edit title + full text, insert a word at the cursor position incl. via microphone (Whisper).
- **LibreTranslate** engine added (backend `_translate_libre` with mirror fallback chain: disroot → argosopentech → vern.cc; env `LIBRETRANSLATE_URL`). OpenAI + LibreTranslate both selectable in Settings. DeepL/Google remain stubs (need API keys).
- **Dismissible error banner** (`ErrorBanner.jsx`) shown when a translation/transcription service is unreachable (with offline detection).
- **IndexedDB client-side word cache** (`lib/idbCache.js`) layered before server cache; shows "cached" badge.
- **Pronounce-on-mark**: marking a word plays its pronunciation via browser TTS (source-language voice).
- **On-page volume control** (Header popover + Settings slider); `ttsVolume` in settings.
- **Title per text** (auto-derived / from sample / editable in toolbar) used in export filenames.
- **Save/Load workspace** as JSON file (`linguascript_<title>_<timestamp>.json`).
- **Anki export** (`Anki_<title>_<timestamp>.csv`, front/back/context) + **Anki import** (loads words as marked vocab with translations).
- Stable word-occurrence token IDs (`parser.js`) so translations/marks survive edits.
- **Fix (insertBefore crash):** disabled Chrome/Google auto-translate app-wide (`<meta name="google" content="notranslate">` via App.js React-19 head hoisting, `translate="no"` + `notranslate` class on `<html>` via useI18n) — auto-translate was rewriting German text nodes and breaking React reconciliation. Favicon rendered via React tree (App.js) instead of manual head injection.

## Backlog / Remaining
- P1: DeepL & Google Translate engines (need user API keys; UI stubs present).
- P1: Word detail side drawer (definitions, grammar tags, per-word audio).
- P2: Rate limiting + TTL index on translation_cache.
- P2: Android APK packaging (currently PWA only).

## Next Tasks
- Wire additional providers when keys provided.
- Add per-word audio playback in popover.

## Update 2026-08-20 (UI-Feinschliff)
- Header: LS-Logo (favicon.svg) ersetzt das Languages-Icon vor dem Titel, größenangepasst (h-9 w-9, rounded-xl). Datei: `frontend/src/components/Header.jsx` (data-testid="app-logo").
- Hellmodus: Übersetzungszellen (zweite Zeile) haben jetzt einen dunkleren Rahmen `hsl(214 20% 62%)`; Dark-Modus unverändert (border-color via `.dark .translation-cell`). Datei: `frontend/src/App.css`.
- DB-Backup für GitHub angelegt: `backend/db_backup/` (translation_cache.json + restore_db.sh + README).
- Vollständige Rekonstruktions-Spezifikation: `/app/README.md` (dt.) und `memory/SPEC_LINGUA_SCRIPT.md`.
- Android-APK-Entwicklung: auf Wunsch des Nutzers vorerst AUSGESETZT.

## Update 2026-08-20 (UI-Tweaks Runde 2) — getestet iteration_5
- Header-Logo auf das entworfene LS-Logo `/logo.png` umgestellt (statt favicon.svg). Datei: Header.jsx.
- Übersetzungszellen-Rahmen im Hellmodus kräftiger: hsl(214 28% 42%), obere Linie 1.5px. Datei: App.css. Dark-Modus unverändert.
- Toolbar umstrukturiert: Titel-Eingabefeld (text-title-input) jetzt rechts, unter der Steuerungszeile; rechte Kante exakt bündig mit "Datei"-Button (0px Differenz, verifiziert). Datei: Toolbar.jsx.
- Neuer klar sichtbarer "Text vorlesen"-Button (read-aloud-button + pause/stop) in der Übersetzungsansicht über dem Raster. Dateien: LinguaScript.jsx, i18n.js (grid.readAloud/pause/resume).
- Titel erscheint bewusst nur in der Übersetzungsansicht (wenn Text geladen), nicht auf dem Home-/Leerbildschirm.

## Update 2026-08-20 (UI-Tweaks Runde 3) — getestet iteration_6
- "Text vorlesen"-Button wieder entfernt (LinguaScript.jsx). Play/Vorlesen bleibt über Header verfügbar.
- Titel-Eingabefeld in die Übersetzungsansicht verschoben: linksbündig, direkt ÜBER dem Hinweissatz (verifiziert: title top 132.5 < hint top 176.5, beide x=84). Datei: LinguaScript.jsx. Aus Toolbar entfernt.
- Toolbar-Buttons auf Icon-only + Tooltips umgestellt (import/audio/edit/marked/file/clear); Suchfeld unverändert. Datei: Toolbar.jsx (Tooltip aus ui/tooltip).
- Bekannt/erwartet: deaktivierte Toolbar-Buttons zeigen im Leerzustand keinen Tooltip (Radix-Verhalten bei disabled). Bei geladenem Text aktiv + Tooltips sichtbar.

## Update 2026-08-24 (DB-Backup + MySQL-Export)
- MongoDB-Backup aktualisiert: backend/db_backup/translation_cache.json (21 Datensätze) + restore_db.sh.
- MySQL-Struktur+Daten: backend/db_backup/mysql_backup.sql (DB lingua_script, Tabelle translation_cache, translations als JSON-Spalte; normalisierte Alternative auskommentiert) + generate_mysql.py Generator.
- Neue Backend-Download-Endpunkte (live aus DB): GET /api/backup/mongodb (JSON), GET /api/backup/mysql (.sql) — mit Content-Disposition attachment. curl-verifiziert.
- Frontend: "Datei"-Menü um zwei Einträge erweitert: download-mongodb-item, download-mysql-item (i18n toolbar.dbMongo/dbMysql). Öffnen die Backend-Download-URLs.
- db_backup/README.md aktualisiert.

## Update 2026-08-24 (Tooltips für deaktivierte Buttons) — getestet iteration_7
- Deaktivierte Toolbar-Buttons (edit/marked/clear) in <span class="inline-flex"> gewickelt, damit Radix-Tooltips auch bei disabled erscheinen. Datei: Toolbar.jsx. Verifiziert 100%.

## Update 2026-08-24 (Logo = Neues Blatt mit Speicher-Warnung) — getestet iteration_8 (6/6)
- Klick auf das Header-Logo startet ein neues Blatt (leert Text/Übersetzungen/Markierungen).
- Bei ungespeicherten Änderungen erscheint zuvor ein AlertDialog (data-testid new-sheet-dialog): Speichern & Neu / Verwerfen & Neu / Abbrechen.
- Dirty-Tracking: gesetzt bei Import/Edit/Mark/Translate/Titeländerung/Anki-Import; zurückgesetzt bei Arbeitsbereich speichern/laden und Leeren. In localStorage persistiert (übersteht Reload).
- Dateien: LinguaScript.jsx (dirty, requestNewSheet, AlertDialog), Header.jsx (Logo als Button + Tooltip + aria-label), i18n.js (header.newSheet, newSheet.*).

## Update 2026-08-24 (Verlassen-Warnung, Wort-Highlight, Verzeichnis-Auswahl) — getestet iteration_9/10
- beforeunload-Warnung bei ungespeicherten Änderungen (dirty). Datei: LinguaScript.jsx.
- Wort-Highlight beim Vorlesen: useTTS.speak(onBoundary) -> spokenWordId; InterlinearGrid Klasse .speaking-word + scrollIntoView; CSS in App.css (light/dark/a11y). Nicht headless-testbar (keine TTS-Stimmen), im echten Browser funktional.
- Verzeichnis-Auswahl beim Speichern via window.showSaveFilePicker in handleSaveWorkspace + handleExportAnki (Helper saveBlob mit Zeit-Heuristik: sofortiger AbortError <250ms -> Fallback downloadBlob; echter Abbruch >250ms -> false). Verifiziert 5/5 (iteration_10).
- new-sheet-save wartet jetzt auf erfolgreichen Save, bevor geleert wird.

## Update 2026-08-24 (Vorlesen: Wort+Satz-Highlight, Save-As-Hinweis)
- Ursache fehlendes Wort-Highlight: onboundary löst bei vielen (Netzwerk-)Stimmen nicht aus. Umgestellt auf Wort-für-Wort-Chunks via speakChunks() + onstart (zuverlässig). Datei: useTTS.js (speakChunks + keepAlive gegen Chrome 15s-Stopp), LinguaScript.handlePlay (Wort-Units + Satz-Sets).
- Satz-Highlight: spokenSentenceIds -> InterlinearGrid .speaking-sentence (dezent), zusätzlich .speaking-word (stark). CSS in App.css (light/dark).
- Save-As: showSaveFilePicker ist im Vorschau-iframe blockiert; funktioniert nur in eigenem Chrome/Edge-Tab. Hinweis-Toast toast.savedNoPicker (einmal pro Session) wenn Picker nicht verfügbar (nicht top-window oder API fehlt). Fallback = Download.
- Nicht headless-testbar: TTS-Highlight (keine Stimmen in Testumgebung).

## Update 2026-08-24 (Highlight-Farbe + Geschwindigkeitsregler)
- Highlight-Farbe des gesprochenen Wortes auf #F4FF52 (Gelb, dunkler Text) geändert; Satz-Highlight in gelbem Ton. App.css (light/dark/a11y).
- Neuer sichtbarer Geschwindigkeitsregler im Header: components/SpeedControl.jsx (Popover Slider 0.5-2.0 + Presets 0.75/1/1.25/1.5), gebunden an settings.ttsRate. Header.jsx (ttsRate/onRateChange Props), LinguaScript übergibt. i18n header.speed (de/en).
- Laufende Wiedergabe kann Rate nicht mid-utterance ändern (SpeechSynthesis-Limit); wirkt beim nächsten Play.
