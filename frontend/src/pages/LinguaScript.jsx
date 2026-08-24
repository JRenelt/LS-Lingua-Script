import React, { useEffect, useMemo, useRef, useState } from "react";
import "../App.css";
import { Toaster, toast } from "sonner";
import { Header } from "../components/Header";
import { Toolbar } from "../components/Toolbar";
import { ImportDialog } from "../components/ImportDialog";
import { AudioImportDialog } from "../components/AudioImportDialog";
import { EditDialog } from "../components/EditDialog";
import { InterlinearGrid } from "../components/InterlinearGrid";
import { SettingsDialog } from "../components/SettingsDialog";
import { ErrorBanner } from "../components/ErrorBanner";
import { Button } from "../components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
} from "../components/ui/alert-dialog";
import { useTheme } from "../hooks/useTheme";
import { useTTS } from "../hooks/useTTS";
import { useI18n } from "../hooks/useI18n";
import { tokenize, plainText, contextForIndex } from "../lib/parser";
import { loadState, saveState, clearState } from "../lib/storage";
import { langNameToCode } from "../lib/samples";
import { FileText, Mic, Sparkles, MousePointerClick } from "lucide-react";
import { Input } from "../components/ui/input";

const DEFAULT_SETTINGS = {
  sourceLang: "English",
  targetLang: "German",
  provider: "openai",
  ttsRate: 0.9,
  ttsPitch: 0.82,
  ttsVolume: 1,
  voiceURI: "",
  fontSize: "md",
  autosave: true,
  a11y: false,
};

const safeName = (s) =>
  (s || "ohne-titel")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "ohne-titel";

const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

const downloadBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const toCSV = (rows) =>
  rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

function parseCSV(text) {
  const rows = [];
  let field = "";
  let row = [];
  let inQ = false;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQ = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQ = true;
      i++;
      continue;
    }
    if (c === ",") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x && x.trim()));
}

const deriveTitle = (text) => {
  const words = (text || "").trim().split(/\s+/).slice(0, 6).join(" ");
  if (!words) return "";
  return words.length > 40 ? words.slice(0, 40) + "…" : words;
};

export default function LinguaScript() {
  const { theme, toggle } = useTheme();
  const { voices, speaking, paused, speak, speakWord, stop, pauseResume } = useTTS();
  const { t } = useI18n();

  const [rawText, setRawText] = useState("");
  const [title, setTitle] = useState("");
  const [translations, setTranslations] = useState({});
  const [marked, setMarked] = useState({});
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [importOpen, setImportOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showMarkedOnly, setShowMarkedOnly] = useState(false);
  const [savedStatus, setSavedStatus] = useState("saved");
  const [errorBanner, setErrorBanner] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [newSheetOpen, setNewSheetOpen] = useState(false);
  const loadedRef = useRef(false);

  // Load persisted state once
  useEffect(() => {
    const s = loadState();
    if (s) {
      setRawText(s.rawText || "");
      setTitle(s.title || "");
      setTranslations(s.translations || {});
      setMarked(s.marked || {});
      setSettings({ ...DEFAULT_SETTINGS, ...(s.settings || {}) });
      setDirty(!!s.dirty);
    }
    loadedRef.current = true;
  }, []);

  // Accessibility mode class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.a11y) root.classList.add("a11y-mode");
    else root.classList.remove("a11y-mode");
  }, [settings.a11y]);

  // Auto-save
  useEffect(() => {
    if (!loadedRef.current) return;
    if (!settings.autosave) return;
    setSavedStatus("saving");
    const id = setTimeout(() => {
      saveState({ rawText, title, translations, marked, settings, dirty });
      setSavedStatus("saved");
    }, 500);
    return () => clearTimeout(id);
  }, [rawText, title, translations, marked, settings, dirty]);

  const tokens = useMemo(() => tokenize(rawText), [rawText]);
  const wordCount = tokens.filter((tk) => tk.isWord).length;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const translatedCount = Object.values(translations).filter((v) => v && v.trim()).length;

  const reportError = (detail) => {
    const msg = typeof navigator !== "undefined" && !navigator.onLine
      ? t("error.offline")
      : detail || t("error.serviceDown");
    setErrorBanner(msg);
  };

  const importText = (text) => {
    setRawText(text);
    setTranslations({});
    setMarked({});
    setSearch("");
    setShowMarkedOnly(false);
    setDirty(true);
    toast.success(t("toast.textLoaded"));
  };

  const handleImport = (text, lang, importedTitle) => {
    if (lang) setSettings((s) => ({ ...s, sourceLang: lang }));
    setTitle(importedTitle || deriveTitle(text));
    importText(text);
  };

  const handleTranscribed = (text) => {
    setTitle(deriveTitle(text));
    importText(text);
  };

  const handleEditSave = (newTitle, newText) => {
    setTitle(newTitle || deriveTitle(newText));
    setRawText(newText);
    setDirty(true);
    toast.success(t("toast.textLoaded"));
  };

  const toggleMark = (id, word) => {
    setDirty(true);
    setMarked((m) => {
      const next = { ...m };
      const wasMarked = !!next[id];
      if (wasMarked) {
        delete next[id];
      } else {
        next[id] = true;
        // Pronounce the word aloud only when marking it.
        speakWord(word, {
          rate: settings.ttsRate,
          pitch: settings.ttsPitch,
          voiceURI: settings.voiceURI,
          volume: settings.ttsVolume,
          langCode: langNameToCode(settings.sourceLang),
        });
      }
      return next;
    });
  };

  const setTranslation = (id, val) => {
    setDirty(true);
    setTranslations((tr) => {
      const next = { ...tr };
      if (val) next[id] = val;
      else delete next[id];
      return next;
    });
  };

  const handlePlay = () => {
    const text = plainText(tokens).trim();
    if (!text) return;
    speak(text, {
      rate: settings.ttsRate,
      pitch: settings.ttsPitch,
      volume: settings.ttsVolume,
      voiceURI: settings.voiceURI,
      langCode: langNameToCode(settings.sourceLang),
    });
  };

  const handleClear = () => {
    setRawText("");
    setTitle("");
    setTranslations({});
    setMarked({});
    setSearch("");
    setShowMarkedOnly(false);
    setDirty(false);
    clearState();
    stop();
    toast.info(t("toast.cleared"));
  };

  const requestNewSheet = () => {
    if (wordCount === 0) return;
    if (dirty) {
      setNewSheetOpen(true);
      return;
    }
    handleClear();
  };

  const handleSaveWorkspace = () => {
    const data = {
      app: "lingua-script",
      version: 1,
      title,
      rawText,
      translations,
      marked,
      settings,
      savedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    downloadBlob(blob, `linguascript_${safeName(title)}_${stamp()}.json`);
    setDirty(false);
    toast.success(t("toast.workspaceSaved"));
  };

  const handleLoadWorkspace = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}"));
        setTitle(data.title || "");
        setRawText(data.rawText || "");
        setTranslations(data.translations || {});
        setMarked(data.marked || {});
        if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
        setSearch("");
        setShowMarkedOnly(false);
        setDirty(false);
        toast.success(t("toast.workspaceLoaded"));
      } catch {
        toast.error(t("toast.workspaceLoadFail"));
      }
    };
    reader.readAsText(file);
  };

  const handleExportAnki = () => {
    const rows = [["front", "back", "context"]];
    tokens.forEach((tk, i) => {
      if (!tk.isWord || !marked[tk.id]) return;
      rows.push([tk.clean, translations[tk.id] || "", contextForIndex(tokens, i)]);
    });
    if (rows.length === 1) {
      toast.info(t("toast.nothingAnki"));
      return;
    }
    const blob = new Blob([toCSV(rows)], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, `Anki_${safeName(title)}_${stamp()}.csv`);
    toast.success(t("toast.ankiExported"));
  };

  const handleImportAnki = (file, filename) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = String(reader.result || "");
        let rows = parseCSV(content);
        if (rows.length && /^(front|source|word)$/i.test((rows[0][0] || "").trim())) {
          rows = rows.slice(1);
        }
        const fronts = rows.map((r) => (r[0] || "").trim()).filter(Boolean);
        if (!fronts.length) {
          toast.error(t("toast.ankiImportFail"));
          return;
        }
        const newText = fronts.join(" ");
        const newTokens = tokenize(newText);
        const words = newTokens.filter((tk) => tk.isWord);
        const tr = {};
        const mk = {};
        rows.forEach((r, idx) => {
          const tk = words[idx];
          if (!tk) return;
          const back = (r[1] || "").trim();
          if (back) tr[tk.id] = back;
          mk[tk.id] = true;
        });
        setRawText(newText);
        setTranslations(tr);
        setMarked(mk);
        const base = (filename || "Anki_deck")
          .replace(/\.[^.]+$/, "")
          .replace(/^Anki_/i, "")
          .replace(/[-_]+/g, " ")
          .trim();
        setTitle(base || "Anki");
        setSearch("");
        setShowMarkedOnly(false);
        setDirty(true);
        toast.success(t("toast.ankiImported"));
      } catch {
        toast.error(t("toast.ankiImportFail"));
      }
    };
    reader.readAsText(file);
  };

  const previewVoice = (uri) => {
    speak("Lingua-script", {
      rate: settings.ttsRate,
      pitch: settings.ttsPitch,
      volume: settings.ttsVolume,
      voiceURI: uri,
    });
  };

  return (
    <div className="App min-h-screen bg-background">
      <Toaster position="top-center" richColors />
      <Header
        theme={theme}
        onToggleTheme={toggle}
        onOpenSettings={() => setSettingsOpen(true)}
        onNewSheet={requestNewSheet}
        onPlay={handlePlay}
        onPause={pauseResume}
        onStop={stop}
        speaking={speaking}
        paused={paused}
        hasText={wordCount > 0}
        savedStatus={savedStatus}
        markedCount={markedCount}
        translatedCount={translatedCount}
        volume={settings.ttsVolume}
        onVolumeChange={(v) => setSettings((s) => ({ ...s, ttsVolume: v }))}
      />

      <ErrorBanner message={errorBanner} onDismiss={() => setErrorBanner(null)} />

      <Toolbar
        onOpenImport={() => setImportOpen(true)}
        onOpenAudio={() => setAudioOpen(true)}
        onOpenEdit={() => setEditOpen(true)}
        onClear={handleClear}
        onSaveWorkspace={handleSaveWorkspace}
        onLoadWorkspace={handleLoadWorkspace}
        onExportAnki={handleExportAnki}
        onImportAnki={handleImportAnki}
        showMarkedOnly={showMarkedOnly}
        onToggleMarked={setShowMarkedOnly}
        search={search}
        onSearch={setSearch}
        hasText={wordCount > 0}
        sourceLang={settings.sourceLang}
        targetLang={settings.targetLang}
      />

      {wordCount === 0 ? (
        <EmptyState onImport={() => setImportOpen(true)} onAudio={() => setAudioOpen(true)} />
      ) : (
        <>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-2">
            <Input
              data-testid="text-title-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder={t("toolbar.titlePlaceholder")}
              className="h-9 w-56 sm:w-72 rounded-full font-display font-medium mb-2"
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MousePointerClick className="h-3.5 w-3.5" />
              {t("grid.hint")}
            </div>
          </div>
          <InterlinearGrid
            tokens={tokens}
            translations={translations}
            marked={marked}
            settings={settings}
            search={search}
            showMarkedOnly={showMarkedOnly}
            onToggleMark={toggleMark}
            onSetTranslation={setTranslation}
            onError={reportError}
          />
        </>
      )}

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImport={handleImport} />
      <AudioImportDialog
        open={audioOpen}
        onOpenChange={setAudioOpen}
        onTranscribed={handleTranscribed}
        onError={reportError}
        sourceLangCode={langNameToCode(settings.sourceLang)}
      />
      <EditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={title}
        text={rawText}
        onSave={handleEditSave}
        sourceLangCode={langNameToCode(settings.sourceLang)}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onChange={setSettings}
        voices={voices}
        onPreviewVoice={previewVoice}
      />

      <AlertDialog open={newSheetOpen} onOpenChange={setNewSheetOpen}>
        <AlertDialogContent data-testid="new-sheet-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("newSheet.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("newSheet.desc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <Button
              data-testid="new-sheet-cancel"
              variant="outline"
              className="rounded-full"
              onClick={() => setNewSheetOpen(false)}
            >
              {t("newSheet.cancel")}
            </Button>
            <Button
              data-testid="new-sheet-discard"
              variant="ghost"
              className="rounded-full text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => {
                setNewSheetOpen(false);
                handleClear();
              }}
            >
              {t("newSheet.discard")}
            </Button>
            <Button
              data-testid="new-sheet-save"
              className="rounded-full bg-primary hover:bg-primary/90"
              onClick={() => {
                setNewSheetOpen(false);
                handleSaveWorkspace();
                handleClear();
              }}
            >
              {t("newSheet.save")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const EmptyState = ({ onImport, onAudio }) => {
  const { t } = useI18n();
  return (
    <div className="max-w-4xl mx-auto px-6 pt-10 pb-24 text-center reveal-in">
      <div className="relative rounded-3xl overflow-hidden mb-8 shadow-xl ring-1 ring-border">
        <img
          src="https://images.pexels.com/photos/159581/dictionary-reference-book-learning-meaning-159581.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Dictionary"
          className="w-full h-56 sm:h-72 object-cover"
        />
        <div className="absolute inset-0 brand-gradient opacity-80" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-white/15 backdrop-blur px-3 py-1 rounded-full mb-3">
            <Sparkles className="h-3.5 w-3.5" /> {t("empty.badge")}
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mb-2">
            {t("empty.title")}
          </h2>
          <p className="text-sky-100 max-w-lg text-sm sm:text-base">{t("empty.desc")}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button data-testid="empty-import-button" size="lg" onClick={onImport} className="rounded-full gap-2">
          <FileText className="h-5 w-5" /> {t("empty.importText")}
        </Button>
        <Button data-testid="empty-audio-button" size="lg" variant="outline" onClick={onAudio} className="rounded-full gap-2">
          <Mic className="h-5 w-5" /> {t("empty.audio")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mt-4">{t("empty.orSample")}</p>
    </div>
  );
};
