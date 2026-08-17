import React from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Toggle } from "../components/ui/toggle";
import { FileText, Mic, Bookmark, Trash2, Search, Download } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

export const Toolbar = ({
  onOpenImport,
  onOpenAudio,
  onClear,
  onExport,
  showMarkedOnly,
  onToggleMarked,
  search,
  onSearch,
  hasText,
  sourceLang,
  targetLang,
}) => {
  const { t } = useI18n();
  return (
    <div
      data-testid="toolbar"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-wrap items-center gap-2"
    >
      <Button
        data-testid="import-text-button"
        onClick={onOpenImport}
        className="rounded-full bg-primary hover:bg-primary/90 gap-2 font-medium"
      >
        <FileText className="h-4 w-4" /> {t("toolbar.importText")}
      </Button>
      <Button
        data-testid="import-audio-button"
        variant="outline"
        onClick={onOpenAudio}
        className="rounded-full gap-2 font-medium border-accent/40 hover:border-accent"
      >
        <Mic className="h-4 w-4" /> {t("toolbar.audioToText")}
      </Button>

      <div className="flex items-center gap-2 ml-auto flex-wrap">
        <span className="text-xs font-mono text-muted-foreground hidden lg:inline">
          {sourceLang} → {targetLang}
        </span>
        <div className="relative">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            data-testid="search-input"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("toolbar.findWord")}
            className="pl-8 h-9 w-36 sm:w-44 rounded-full"
            disabled={!hasText}
          />
        </div>
        <Toggle
          data-testid="filter-marked-toggle"
          pressed={showMarkedOnly}
          onPressedChange={onToggleMarked}
          disabled={!hasText}
          className="rounded-full data-[state=on]:bg-[#FFC8C8] data-[state=on]:text-[#7A1C1C] gap-1.5 h-9"
        >
          <Bookmark className="h-4 w-4" /> {t("toolbar.marked")}
        </Toggle>
        <Button
          data-testid="export-vocabulary-button"
          variant="ghost"
          size="icon"
          onClick={onExport}
          disabled={!hasText}
          className="rounded-full"
          title={t("toolbar.exportTitle")}
        >
          <Download className="h-4 w-4" />
        </Button>
        <Button
          data-testid="clear-button"
          variant="ghost"
          size="icon"
          onClick={onClear}
          disabled={!hasText}
          className="rounded-full text-destructive hover:text-destructive hover:bg-destructive/10"
          title={t("toolbar.clearTitle")}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
