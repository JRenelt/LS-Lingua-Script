# Lingua-script — Vollständige Rekonstruktions-Spezifikation

> Diese Datei beschreibt die App **Lingua-script** so vollständig, dass sie aus dieser
> Beschreibung heraus im aktuellen Zustand neu generiert werden kann.
> Stand: 2026-08-20. Sprache der App-Bedienung/Chat: **Deutsch**.

---

## 1. Produktüberblick

**Lingua-script** ist eine Cross-Platform Progressive Web App (PWA) zum kontextbezogenen
Vokabellernen. Ein beliebiger Text wird **Wort für Wort** in ein **Interlinear-Raster**
zerlegt: Über jedem Quellwort steht eine anklickbare Zelle für die Übersetzung.

Kernidee: **Lesen → Markieren → im Kontext übersetzen → hören → als Anki-Deck exportieren.**

### Feature-Liste (alle implementiert)
1. Interlinear-Raster: jedes Wort ist eine Einheit aus „Quellwort" (oben) + „Übersetzungszelle" (unten).
2. Text-Import: Zwischenablage einfügen, `.txt` hochladen oder Beispieltext wählen.
3. Audio → Text: Mikrofon-Aufnahme oder Datei-Upload, Transkription per OpenAI Whisper.
4. Bearbeiten-Dialog: Titel/Text ändern + Wort an Cursor-Position per Mikrofon einfügen.
5. Kontextbezogene Übersetzung pro Wort (Popover) via OpenAI (GPT) **oder** LibreTranslate.
6. Wort markieren (als „unbekannt", Pale-Red) — beim Markieren wird das Wort **automatisch vorgelesen** (TTS).
7. Text-to-Speech: ganzen Text vorlesen, Pause/Stop, Stimme/Geschwindigkeit/Tonhöhe/**Lautstärke** einstellbar.
8. Lautstärkeregler im Header (Popover-Slider).
9. Titel für importierte Texte (auto-abgeleitet oder manuell).
10. Arbeitsstand als `.json` speichern/laden (mit Zeitstempel im Dateinamen).
11. Anki-Export (CSV mit `Anki_`-Präfix) und Anki-Import (CSV/TXT).
12. Suche nach Wort (Highlight), Filter „nur markierte anzeigen".
13. Zweisprachige Oberfläche (Deutsch/Englisch) umschaltbar, Standard **Deutsch**.
14. Dunkel-/Hellmodus.
15. Barrierefreier Modus (Hoher Kontrast, starke Fokusrahmen).
16. Auto-Speichern des Arbeitsbereichs in `localStorage`.
17. Zwei-Ebenen-Cache für Übersetzungen: **IndexedDB** (Client) + **MongoDB** (Server).
18. Fehlerbanner bei nicht erreichbarem Übersetzungsdienst / Offline.
19. PWA: Manifest + „LS"-Favicon (SVG).

### Konstruktions-Constraints (kritisch — nicht entfernen)
- **React 19 head-Hoisting**: `<link>`/`<meta>` werden in Komponenten gerendert (in `App.js`),
  NIEMALS manuell via `document.head.appendChild(...)` einfügen → verursacht `insertBefore`-Crash.
- **Chrome Auto-Translate-Schutz**: Da die UI Deutsch ist, versucht Chrome die Seite zu
  übersetzen und mutiert Textknoten zu `<font>`-Tags → bricht React-Reconciliation.
  Deshalb: `<html lang="..." translate="no" class="notranslate">`, `<meta name="google" content="notranslate">`,
  und in `useI18n` wird `translate="no"` + Klasse `notranslate` gesetzt. **Nicht entfernen.**

---

## 2. Technologie-Stack

- **Frontend**: React 19.0.0, react-router-dom 7, CRA + CRACO 7 (Alias `@` → `src`),
  Tailwind CSS 3.4 (`darkMode: ["class"]`), shadcn/ui (Radix UI), lucide-react (Icons),
  sonner (Toasts), axios, @tanstack/react-query (nur QueryClientProvider gesetzt).
- **Backend**: FastAPI 0.110, Motor (async MongoDB) 3.3.1, httpx, pydantic 2,
  `emergentintegrations` (LlmChat + OpenAISpeechToText).
- **DB**: MongoDB. Eine Sammlung: `translation_cache`.
- **Web APIs**: Web Speech API (`speechSynthesis`), MediaRecorder, IndexedDB, localStorage, Clipboard.
- **Prozess-Management**: supervisor (backend :8001, frontend :3000). Kubernetes-Ingress routet `/api` → Backend.

### Verzeichnisstruktur
```
/app/
├── backend/
│   ├── .env
│   ├── server.py
│   ├── requirements.txt
│   └── db_backup/            # DB-Export + restore_db.sh
├── frontend/
│   ├── .env
│   ├── craco.config.js  postcss.config.js  tailwind.config.js  package.json
│   ├── public/
│   │   ├── index.html        # notranslate-Schutz, PostHog, Emergent-Script
│   │   ├── manifest.json      favicon.svg   logo.png
│   └── src/
│       ├── index.js  App.js  App.css  index.css
│       ├── pages/LinguaScript.jsx          # Haupt-Orchestrator
│       ├── components/
│       │   ├── Header.jsx  Toolbar.jsx  ImportDialog.jsx  AudioImportDialog.jsx
│       │   ├── EditDialog.jsx  InterlinearGrid.jsx  TranslationPopover.jsx
│       │   ├── SettingsDialog.jsx  ErrorBanner.jsx  VolumeControl.jsx
│       │   └── ui/            # shadcn-Komponenten
│       ├── hooks/useTTS.js  useI18n.jsx  useTheme.js
│       └── lib/api.js  parser.js  storage.js  idbCache.js  samples.js  i18n.js
```

---

## 3. Umgebungsvariablen

**backend/.env**
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY=<Emergent Universal Key>   # für OpenAI Text + Whisper
```
Optional (nicht gesetzt, Default im Code): `LIBRETRANSLATE_URL` (Default `https://translate.disroot.org`).

**frontend/.env**
```
REACT_APP_BACKEND_URL=<externe Preview-/Prod-URL>
WDS_SOCKET_PORT=443
ENABLE_HEALTH_CHECK=false
```
Frontend ruft immer `${REACT_APP_BACKEND_URL}/api/...` auf.

---

## 4. Backend-Spezifikation (`backend/server.py`)

Aufbau: `FastAPI()` + `APIRouter(prefix="/api")`, CORS-Middleware (Origins aus `CORS_ORIGINS`),
Motor-Client auf `MONGO_URL`/`DB_NAME`.

### Konstanten
- `LANG_CODE`: Map von Sprachnamen (lowercase) → ISO-Code für: english, german, french,
  spanish, italian, portuguese, dutch, russian, latin, greek, swedish, polish, turkish,
  japanese, chinese, arabic.
- `LIBRETRANSLATE_FALLBACKS = [https://translate.disroot.org, https://translate.argosopentech.com, https://lt.vern.cc]`.

### Pydantic-Modelle
```python
class TranslateRequest(BaseModel):
    word: str
    context: str = ""
    source_lang: str = "English"
    target_lang: str = "German"
    provider: str = "openai"      # "openai" | "libre"

class TranslateResponse(BaseModel):
    word: str
    translations: List[str]
    cached: bool = False
```

### Hilfsfunktionen
- `_lang_code(name)`: Name → ISO-Code (Fallback: erste 2 Buchstaben).
- `_clean_word(w)`: entfernt führende/abschließende Nicht-Wort-Zeichen (Unicode inkl. äöüß…), lowercased.
- `_parse_candidates(raw)`: parst LLM-Antwort. Entfernt ```` ```json ````-Fences, versucht `json.loads`
  (Objekt mit `translations`, Liste, oder erstes Value), dedupliziert case-insensitiv, max. 5.
  Fallback: split an `,`/`;`/`|`/Zeilenumbruch.

### Endpunkte
1. **`GET /api/`** → `{"message": "Lingua-script API"}`.

2. **`POST /api/translate`** → `TranslateResponse`
   - `clean = _clean_word(word)`; wenn leer → leere Übersetzung.
   - `cache_key = f"{clean}|{source_lang.lower()}|{target_lang.lower()}|{provider.lower()}"`.
   - Cache-Lookup in `db.translation_cache` (`{"key": cache_key}`); Treffer → `cached=True` zurück.
   - **provider == "libre"**: `_translate_libre` (siehe unten).
   - **sonst (openai)**: `LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"translate-{cache_key}", system_message=...).with_model("openai", "gpt-5.4")`,
     `send_message(UserMessage(text=prompt))`. System-Message: „expert bilingual lexicographer",
     gibt **2–4** kurze Optionen zurück, beste zuerst, **nur JSON** `{"translations":[...]}`.
     Prompt enthält Source/Target-Sprache, Satz/Kontext und das einzelne Wort.
   - Kandidaten via `_parse_candidates`. Bei Erfolg: Upsert in `translation_cache` mit Feldern
     `key, word, source_lang, target_lang, translations, updated_at (ISO)`.
   - Rückgabe mit `cached=False`.

3. **`POST /api/transcribe`** (multipart: `file`, optional `language`) → `{"text": ...}`
   - Max 25 MB (sonst 413).
   - `OpenAISpeechToText(api_key=EMERGENT_LLM_KEY).transcribe(file=BytesIO, model="whisper-1", response_format="json", [language])`.
   - Fehler → 502.

### `_translate_libre(word, req)`
- Quell/Ziel-ISO via `_lang_code`; wenn gleich → `[word]`.
- Iteriert `LIBRETRANSLATE_URL` + Fallbacks, `POST {base}/translate` mit
  `{"q": word, "source": src, "target": tgt, "format": "text"}` (httpx, Timeout 15s/connect 5s).
- Erste nicht-leere `translatedText` → `[text]`. Alle fehlgeschlagen → 502
  „Übersetzungsdienst (LibreTranslate) nicht erreichbar".

### Provider-Status
- `openai` und `libre` **aktiv**. `deepl` und `google` sind im Frontend als „bald verfügbar"
  (disabled) vorbereitet, im Backend nicht implementiert (benötigen API-Keys des Nutzers).

---

## 5. Datenbank

Sammlung **`translation_cache`** (MongoDB + gespiegelt clientseitig in IndexedDB):
```json
{
  "key": "light|english|german",     // word|source|target  (Server nutzt zusätzlich |provider)
  "word": "light",
  "source_lang": "English",
  "target_lang": "German",
  "translations": ["Lampe", "Licht", "Leuchte"],
  "updated_at": "2026-08-17T10:20:59.482507+00:00"
}
```
Backup/Restore: `backend/db_backup/translation_cache.json` (jsonArray) + `restore_db.sh`
(liest `MONGO_URL`/`DB_NAME` aus `.env`, `mongoimport --mode=upsert --upsertFields=_id`).

---

## 6. Frontend-Kernlogik

### 6.1 Einstiegspunkte
- **`index.js`**: `ReactDOM.createRoot` → `<StrictMode><QueryClientProvider><App/></>`.
  QueryClient: `staleTime 60s`, `refetchOnWindowFocus:false`.
- **`App.js`**: `<I18nProvider>` umschließt gerenderte `<link rel="icon" .../>`,
  `<link rel="apple-touch-icon" .../>`, `<meta name="google" content="notranslate"/>`
  (React-19-Hoisting) + `<TooltipProvider>` + `<BrowserRouter>` mit einer Route `/` → `LinguaScript`.

### 6.2 Zustand & Persistenz (`pages/LinguaScript.jsx`)
Zentrale Zustände: `rawText`, `title`, `translations` (Map tokenId→string),
`marked` (Map tokenId→true), `settings`, plus UI-Flags (`importOpen`, `audioOpen`, `editOpen`,
`settingsOpen`, `search`, `showMarkedOnly`, `savedStatus`, `errorBanner`).

`DEFAULT_SETTINGS`:
```js
{ sourceLang:"English", targetLang:"German", provider:"openai",
  ttsRate:0.9, ttsPitch:0.82, ttsVolume:1, voiceURI:"",
  fontSize:"md", autosave:true, a11y:false }
```
- **Laden**: beim Mount `loadState()` (localStorage-Key `lingua-script-state-v1`).
- **Auto-Save**: bei Änderung von `rawText/title/translations/marked/settings`, 500 ms debounce,
  nur wenn `settings.autosave`; setzt `savedStatus` „saving" → „saved".
- **a11y**: Klasse `a11y-mode` an `<html>` toggeln.

Wichtige Handler:
- `handleImport(text, lang, title)`: setzt ggf. Quellsprache, Titel (oder `deriveTitle`), lädt Text (reset translations/marked).
- `handleTranscribed(text)` / `handleEditSave(title,text)`.
- `toggleMark(id, word)`: an-/abwählen; **beim Markieren** `speakWord(word, {rate,pitch,voiceURI,volume, langCode(sourceLang)})`.
- `setTranslation(id, val)`.
- `handlePlay()`: ganzen `plainText(tokens)` vorlesen. `pauseResume`, `stop` aus `useTTS`.
- `handleClear()`: alles leeren + `clearState()` + `stop()`.
- `handleSaveWorkspace()`: JSON `{app:"lingua-script",version:1,title,rawText,translations,marked,settings,savedAt}`
  → Download `linguascript_<safeName(title)>_<stamp>.json`.
- `handleLoadWorkspace(file)`: JSON parsen → Zustände setzen.
- `handleExportAnki()`: Zeilen `["front","back","context"]` + je markiertem Wort
  `[clean, translation, contextForIndex]`; leer → Info-Toast; sonst CSV `Anki_<safeName>_<stamp>.csv`.
- `handleImportAnki(file, filename)`: CSV parsen, optional Kopfzeile (`front|source|word`) überspringen,
  Fronts → neuer Text, Backs → Übersetzungen (alle Wörter markiert), Titel aus Dateiname (`Anki_`-Präfix entfernt).
- `reportError(detail)`: Offline-Text wenn `!navigator.onLine`, sonst `detail` oder Standard-Fehlertext.

Hilfen: `safeName` (slug, max 40), `stamp` (ISO ohne `:`/`.`, 19 Zeichen), `downloadBlob`,
`toCSV` (mit Quote-Escaping), `parseCSV` (State-Machine mit Quote-Handling), `deriveTitle` (erste ≤6 Wörter, ≤40 Zeichen).

Layout: `<Toaster position="top-center" richColors/>`, `<Header/>`, `<ErrorBanner/>`, `<Toolbar/>`,
dann `EmptyState` wenn `wordCount===0`, sonst Hinweiszeile + `<InterlinearGrid/>`; darunter alle Dialoge.

### 6.3 Parser (`lib/parser.js`)
- `WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ0-9'’-]+/u`.
- `tokenize(text)`: split an Whitespace-Gruppen; erzeugt Tokens `{id, raw, clean, isWord, isSpace?}`.
  **Wort-ID stabil**: `w:<clean>#<n-tes Vorkommen>` (überlebt Re-Tokenisierung → Marks/Übersetzungen bleiben zugeordnet).
  Whitespace: `sp-<i>`; sonstige Zeichen: `t-<i>`.
- `contextForIndex(tokens, index)`: Satz um Index (Grenzen `.!?`); Fallback ±6 Tokens.
- `plainText(tokens)`: alle `raw` konkateniert.

### 6.4 API-Client (`lib/api.js`)
- `translateWord({word,context,sourceLang,targetLang,provider})` → `POST /api/translate`.
- `transcribeAudio(file, languageCode)` → `POST /api/transcribe` (multipart) → `text`.

### 6.5 Caching
- **`lib/storage.js`**: localStorage-Workspace (`loadState/saveState/clearState`, Key `lingua-script-state-v1`).
- **`lib/idbCache.js`**: IndexedDB DB `lingua-script`, Store `translations`.
  `cacheKey(word,src,tgt,provider)` (lowercased), `idbGet(key)`, `idbSet(key,value)`. Alles fehlertolerant.

### 6.6 TTS-Hook (`hooks/useTTS.js`)
`{voices, speaking, paused, speak, speakWord, stop, pauseResume, supported}`.
- Lädt Stimmen (`onvoiceschanged`).
- `speak(text,{rate,pitch,voiceURI,langCode,volume})`: setzt Play/Pause-UI-State, wählt Stimme via voiceURI oder langCode-Präfix.
- `speakWord(...)`: „fire-and-forget" (ohne UI-State) — für Auto-Vorlesen beim Markieren.
- `pauseResume`, `stop` via `speechSynthesis`.

### 6.7 i18n
- **`lib/i18n.js`**: `UI_LANGS` (de 🇩🇪, en 🇬🇧) + `STRINGS.de`/`STRINGS.en` (vollständige Key-Tabelle,
  siehe unten) + `translate(lang,key,params)` (mit `{name}`-Platzhalter, Fallback de → key).
- **`hooks/useI18n.jsx`**: Context-Provider. `lang` aus `localStorage['lingua-ui-lang']` (Default **de**).
  Effekt setzt `document.documentElement.lang`, **`translate="no"`**, Klasse **`notranslate`**.
  `useI18n()` → `{lang, setLang, t}`.

### 6.8 Theme (`hooks/useTheme.js`)
`theme` aus `localStorage['lingua-theme']` (Default `light`); toggelt `.dark` an `<html>`.

### 6.9 Sprachen & Beispiele (`lib/samples.js`)
- `LANGUAGES`: 16 Einträge `{code,name}` (en,de,fr,es,it,pt,nl,ru,la,el,sv,pl,tr,ja,zh,ar).
- `langNameToCode(name)`.
- `SAMPLE_TEXTS`: 4 Beispieltexte (English „The Lighthouse Keeper", French „Le Petit Marché",
  German „Der Wald im Herbst", Spanish „El Viaje en Tren") — je `{lang,title,text}`.

---

## 7. Komponenten-Spezifikation (data-testid beachten)

- **Header.jsx** (`app-header`, sticky, `brand-gradient`): Logo „Lingua-script" + Untertitel,
  Badges `stat-marked`/`stat-translated`, TTS-Controls (`tts-play-button`/`tts-pause-button`/`tts-stop-button`),
  `<VolumeControl>`, Save-Status (`save-status`, `notranslate`), Theme-Toggle (`theme-toggle-button`),
  Settings (`settings-open-button`). Props aus `LinguaScript`.
- **Toolbar.jsx** (`toolbar`): Buttons `import-text-button`, `import-audio-button`, `edit-open-button`,
  Titel-Input `text-title-input` (nur bei Text), Suche `search-input`, Toggle `filter-marked-toggle`,
  Datei-Menü `file-menu-button` mit Items `save-workspace-item`, `load-workspace-item`,
  `export-anki-item`, `import-anki-item`; `clear-button`; versteckte File-Inputs
  `load-workspace-input` (.json), `import-anki-input` (.csv/.txt).
- **ImportDialog.jsx** (`import-dialog`): `import-clipboard-button`, `import-file-button` (+`import-file-input` .txt),
  `import-textarea`, Beispielkarten `sample-<lang>`, `import-apply-button`.
- **AudioImportDialog.jsx** (`audio-dialog`): Mikro-Kreis (Puls bei Aufnahme), `audio-record-button`/
  `audio-stop-record-button`, `audio-upload-button` (+`audio-upload-input`), Loader „Transkribiere…",
  Transkript-Box `audio-transcript`, `audio-apply-button`. Nutzt MediaRecorder → `transcribeAudio`.
- **EditDialog.jsx** (`edit-dialog`): `edit-title-input`, `edit-textarea` (merkt Cursor via
  `onSelect/onKeyUp/onClick`), Mikro `edit-mic-button`/`edit-mic-stop-button` (fügt transkribiertes
  Wort an Cursor ein, mit intelligenten Leerzeichen), `edit-save-button`.
- **InterlinearGrid.jsx** (`interlinear-grid`, `.interlinear-flow`): rendert Tokens.
  Zeilenumbruch-Whitespace → `.word-unit.spacer` (voll breit). Wort → Button `source-word-cell-<i>`
  (`.source-word`, `.marked` wenn markiert, gelbes Outline bei Suchtreffer) + `<TranslationPopover>`.
  Interpunktion → `punct-unit-<i>`. `showMarkedOnly` dimmt unmarkierte (opacity 0.22).
  Schriftgröße via `SIZE_CLASS {sm,md,lg}`.
- **TranslationPopover.jsx** (`translation-cell-<i>` Trigger, `translation-suggestion-popover`):
  Beim Öffnen `fetchSuggestions()`: erst IndexedDB (`idbGet`), sonst `translateWord`; Ergebnis in IDB (`idbSet`).
  Zeigt „gespeichert"-Badge (`cached`), Optionen `translation-option-<i>` (erste = „beste"),
  Refetch `translation-refetch-button` (force), Eigen-Input `translation-custom-input` +
  `translation-custom-save`, Löschen `translation-clear-button`. `onError` bei Fehler.
- **SettingsDialog.jsx** (`settings-dialog`): UI-Sprache (`ui-lang-de`/`ui-lang-en`),
  `setting-source-lang`, `setting-target-lang`, `setting-provider` (PROVIDERS: openai✓, libre✓,
  deepl✗, google✗ „bald verfügbar"), `setting-voice`, Slider `setting-tts-rate` (0.5–1.5),
  `setting-tts-pitch` (0.5–1.3), `setting-tts-volume` (0–1), `setting-font-size`,
  Switches `setting-autosave`, `setting-a11y`, Cache-Hinweis-Badge.
- **ErrorBanner.jsx** (`error-banner`, role="alert"): Nachricht + `error-banner-dismiss`.
- **VolumeControl.jsx** (`volume-control-button` → Popover `volume-popover`, `volume-slider` 0–1;
  Icon wechselt VolumeX/Volume1/Volume2 je nach Pegel).

---

## 8. Styling & Design

### Fonts (Google Fonts): Outfit (Display), Inter (Body), JetBrains Mono (Mono).
### Farbsystem (`index.css`, HSL CSS-Variablen)
- **Light**: `--background 210 17% 98%`, `--foreground 210 73% 15%`, `--primary 210 73% 15%`,
  `--accent 207 65% 36%`, `--destructive 0 72% 51%`, `--radius 0.75rem`, u.a.
- **Dark** (`.dark`): `--background 209 68% 7%`, `--foreground 210 17% 98%`, `--primary/--accent 199 92% 60%`, u.a.
- Tailwind (`tailwind.config.js`): `darkMode:["class"]`, Farben aus `hsl(var(--...))`,
  Radius-Skala aus `--radius`, `tailwindcss-animate` Plugin, Accordion-Keyframes.

### Kern-CSS (`App.css`)
- `.interlinear-flow`: flex wrap, `gap 6px 8px`.
- `.word-unit`: flex column.
- `.source-word`: Outfit 500, `border-radius 8px 8px 0 0`, Hover = secondary.
  `.marked`: Hintergrund `#FFC8C8`, Text `#7A1C1C`, Rand `#FCA5A5` (Dark-Variante: `#3A1B22`/`#FECDD3`/`#9F1239`).
  `.punct`: transparent, Cursor default.
- `.translation-cell`: JetBrains Mono 0.72rem kursiv, `border-radius 0 0 8px 8px`, gestrichelt;
  `.filled` = solide + normal; `.empty` = 0.5 Deckkraft.
- `.brand-gradient`: `linear-gradient(135deg,#0A2540,#113254 55%,#206095)`.
- Animationen: `.tts-pulse`, `.reveal-in`. `::selection` blau.
- **`.a11y-mode`**: 3px gelbe Fokus-Outlines, fettere Wörter, kontraststarke markierte Wörter
  (`#ff9d9d`/`#4a0000`/`#b91c1c`), solide Zellen, dunkler Header (`#08213a`), sichtbarere muted-Texte.

### EmptyState
Hero mit Pexels-Bild (Dictionary) + `brand-gradient`-Overlay, Badge, Titel/Beschreibung (i18n),
Buttons `empty-import-button` / `empty-audio-button`.

---

## 9. PWA-Assets
- **`public/index.html`**: `<html lang translate="no" class="notranslate">`,
  `<meta name="google" content="notranslate">`, `theme-color #0A2540`, Manifest-Link,
  Favicon (SVG), apple-touch-icon (logo.png), DataCloneError-Suppressor-Script,
  Emergent-Script + PostHog-Snippet (Analytics), `<div id="root">`.
- **`manifest.json`**: name „Lingua-script — Interlinear Translation Tool", `display:standalone`,
  `theme_color #0A2540`, `background_color #F8F9FA`, Icons favicon.svg + logo.png (512, maskable).
- **`favicon.svg`**: abgerundetes Quadrat `#0A2540` mit „LS" (`#7dd3fc`, Georgia bold) + Akzentlinie `#206095`.

---

## 10. i18n-Schlüssel (Referenz)
Namensräume in `STRINGS` (jeweils de + en identische Keys):
`header.*` (marked, translated, readAloud, saved, volume),
`toolbar.*` (importText, audioToText, edit, findWord, marked, exportTitle, clearTitle,
titlePlaceholder, file, saveWorkspace, loadWorkspace, exportAnki, importAnki),
`import.*`, `audio.*`, `edit.*`, `grid.hint`, `word.markTitle`, `cell.addTranslation`,
`pop.*` (contextTranslation, cached, best, translating, noSuggestions, custom),
`settings.*` (title, desc, interfaceLang, sourceLang, targetLang, engine, tts, voice, voiceAuto,
speed, pitch, pitchHint, volume, fontSize, small/medium/large, autosave(+Hint), a11y(+Hint), cacheNote),
`provider.*` (openai, libre, soon),
`empty.*` (badge, title, desc, importText, audio, orSample),
`error.*` (offline, serviceDown, dismiss),
`toast.*` (pasted, clipEmpty, clipDenied, loaded{name}, nothingImport, textLoaded, transcribed,
noSpeech, transcribeFail, micDenied, cleared, nothingExport, exported, workspaceSaved,
workspaceLoaded, workspaceLoadFail, ankiExported, ankiImported, ankiImportFail, nothingAnki).

---

## 11. Setup / Start (Reproduktion)
1. Backend: `pip install -r backend/requirements.txt` (inkl. `emergentintegrations` via Extra-Index),
   `.env` mit MONGO_URL/DB_NAME/CORS_ORIGINS/EMERGENT_LLM_KEY.
2. Frontend: `yarn install`, `.env` mit `REACT_APP_BACKEND_URL`.
3. Start über supervisor (backend :8001 via uvicorn `server:app`, frontend :3000 via craco).
4. Optional DB-Seed: `bash backend/db_backup/restore_db.sh`.
5. Smoke-Test: `curl $REACT_APP_BACKEND_URL/api/` → `{"message":"Lingua-script API"}`.

## 12. Offene/zukünftige Aufgaben
- DeepL & Google Translate real anbinden (UI vorbereitet, Keys nötig) — P1.
- Überschreib-Warnung bei Anki/JSON-Import (ungespeicherter Stand) — P2.
- Verpacken als Android-APK für Offline-Nutzung — P2.
