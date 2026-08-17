import React, { useEffect, useMemo, useRef, useState } from "react";
import "../App.css";
import { Toaster, toast } from "sonner";
import { Header } from "../components/Header";
import { Toolbar } from "../components/Toolbar";
import { ImportDialog } from "../components/ImportDialog";
import { AudioImportDialog } from "../components/AudioImportDialog";
import { InterlinearGrid } from "../components/InterlinearGrid";
import { SettingsDialog } from "../components/SettingsDialog";
import { Button } from "../components/ui/button";
import { useTheme } from "../hooks/useTheme";
import { useTTS } from "../hooks/useTTS";
import { useI18n } from "../hooks/useI18n";
import { tokenize, plainText, contextForIndex } from "../lib/parser";
import { loadState, saveState, clearState } from "../lib/storage";
import { langNameToCode } from "../lib/samples";
import { FileText, Mic, Sparkles, MousePointerClick } from "lucide-react";

const DEFAULT_SETTINGS = {
  sourceLang: "English",
  targetLang: "German",
  provider: "openai",
  ttsRate: 0.9,
  ttsPitch: 0.82,
  voiceURI: "",
  fontSize: "md",
  autosave: true,
};

export default function LinguaScript() {
  const { theme, toggle } = useTheme();
  const { voices, speaking, paused, speak, stop, pauseResume } = useTTS();
  const { t } = useI18n();

  const [rawText, setRawText] = useState("");
  const [translations, setTranslations] = useState({});
  const [marked, setMarked] = useState({});
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [importOpen, setImportOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showMarkedOnly, setShowMarkedOnly] = useState(false);
  const [savedStatus, setSavedStatus] = useState("saved");
  const loadedRef = useRef(false);

  // Load persisted state once
  useEffect(() => {
    const s = loadState();
    if (s) {
      setRawText(s.rawText || "");
      setTranslations(s.translations || {});
      setMarked(s.marked || {});
      setSettings({ ...DEFAULT_SETTINGS, ...(s.settings || {}) });
    }
    loadedRef.current = true;
  }, []);

  // Auto-save
  useEffect(() => {
    if (!loadedRef.current) return;
    if (!settings.autosave) return;
    setSavedStatus("saving");
    const t = setTimeout(() => {
      saveState({ rawText, translations, marked, settings });
      setSavedStatus("saved");
    }, 500);
    return () => clearTimeout(t);
  }, [rawText, translations, marked, settings]);

  const tokens = useMemo(() => tokenize(rawText), [rawText]);
  const wordCount = tokens.filter((t) => t.isWord).length;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const translatedCount = Object.values(translations).filter((v) => v && v.trim()).length;

  const importText = (text) => {
    setRawText(text);
    setTranslations({});
    setMarked({});
    setSearch("");
    setShowMarkedOnly(false);
    toast.success(t("toast.textLoaded"));
  };

  const handleImport = (text, lang) => {
    if (lang) setSettings((s) => ({ ...s, sourceLang: lang }));
    importText(text);
  };

  const toggleMark = (id) => {
    setMarked((m) => {
      const next = { ...m };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  };

  const setTranslation = (id, val) => {
    setTranslations((t) => {
      const next = { ...t };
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
      voiceURI: settings.voiceURI,
      langCode: langNameToCode(settings.sourceLang),
    });
  };

  const handleClear = () => {
    setRawText("");
    setTranslations({});
    setMarked({});
    setSearch("");
    setShowMarkedOnly(false);
    clearState();
    stop();
    toast.info(t("toast.cleared"));
  };

  const handleExport = () => {
    const rows = [["source", "translation", "marked", "context"]];
    tokens.forEach((tk, i) => {
      if (!tk.isWord) return;
      const tr = translations[tk.id] || "";
      const mk = marked[tk.id] ? "yes" : "";
      if (!tr && !mk) return;
      rows.push([tk.clean, tr, mk, contextForIndex(tokens, i)]);
    });
    if (rows.length === 1) {
      toast.info(t("toast.nothingExport"));
      return;
    }
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lingua-script-vocabulary.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("toast.exported"));
  };

  const previewVoice = (uri) => {
    speak("Lingua-script", { rate: settings.ttsRate, pitch: settings.ttsPitch, voiceURI: uri });
  };

  return (
    <div className="App min-h-screen bg-background">
      <Toaster position="top-center" richColors />
      <Header
        theme={theme}
        onToggleTheme={toggle}
        onOpenSettings={() => setSettingsOpen(true)}
        onPlay={handlePlay}
        onPause={pauseResume}
        onStop={stop}
        speaking={speaking}
        paused={paused}
        hasText={wordCount > 0}
        savedStatus={savedStatus}
        markedCount={markedCount}
        translatedCount={translatedCount}
      />

      <Toolbar
        onOpenImport={() => setImportOpen(true)}
        onOpenAudio={() => setAudioOpen(true)}
        onClear={handleClear}
        onExport={handleExport}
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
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
          />
        </>
      )}

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImport={handleImport} />
      <AudioImportDialog
        open={audioOpen}
        onOpenChange={setAudioOpen}
        onTranscribed={(t) => importText(t)}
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
        <p className="text-sky-100 max-w-lg text-sm sm:text-base">
          {t("empty.desc")}
        </p>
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
