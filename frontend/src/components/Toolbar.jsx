import React, { useRef } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Toggle } from "../components/ui/toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "../components/ui/dropdown-menu";
import {
  FileText,
  Mic,
  Bookmark,
  Trash2,
  Search,
  Pencil,
  FolderDown,
  FolderUp,
  FileDown,
  FileUp,
  ChevronDown,
} from "lucide-react";
import { useI18n } from "../hooks/useI18n";

export const Toolbar = ({
  onOpenImport,
  onOpenAudio,
  onOpenEdit,
  onClear,
  onSaveWorkspace,
  onLoadWorkspace,
  onExportAnki,
  onImportAnki,
  showMarkedOnly,
  onToggleMarked,
  search,
  onSearch,
  hasText,
  sourceLang,
  targetLang,
  title,
  onTitleChange,
}) => {
  const { t } = useI18n();
  const wsRef = useRef(null);
  const ankiRef = useRef(null);

  return (
    <div
      data-testid="toolbar"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-wrap items-start justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2">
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
        <Button
          data-testid="edit-open-button"
          variant="outline"
          onClick={onOpenEdit}
          disabled={!hasText}
          className="rounded-full gap-2 font-medium"
        >
          <Pencil className="h-4 w-4" /> {t("toolbar.edit")}
        </Button>
      </div>

      <div className="flex flex-col items-end gap-2 ml-auto">
        <div className="flex items-center gap-2 flex-wrap justify-end">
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button data-testid="file-menu-button" variant="outline" className="rounded-full gap-1 h-9">
                <FolderDown className="h-4 w-4" /> {t("toolbar.file")}
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem data-testid="save-workspace-item" disabled={!hasText} onClick={onSaveWorkspace}>
                <FolderDown className="h-4 w-4 mr-2" /> {t("toolbar.saveWorkspace")}
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="load-workspace-item" onClick={() => wsRef.current?.click()}>
                <FolderUp className="h-4 w-4 mr-2" /> {t("toolbar.loadWorkspace")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem data-testid="export-anki-item" disabled={!hasText} onClick={onExportAnki}>
                <FileDown className="h-4 w-4 mr-2" /> {t("toolbar.exportAnki")}
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="import-anki-item" onClick={() => ankiRef.current?.click()}>
                <FileUp className="h-4 w-4 mr-2" /> {t("toolbar.importAnki")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {hasText && (
          <Input
            data-testid="text-title-input"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t("toolbar.titlePlaceholder")}
            className="h-9 w-52 sm:w-64 rounded-full font-display font-medium self-end"
          />
        )}

        <input
          ref={wsRef}
          data-testid="load-workspace-input"
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onLoadWorkspace(f);
            e.target.value = "";
          }}
        />
        <input
          ref={ankiRef}
          data-testid="import-anki-input"
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportAnki(f, f.name);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
};
