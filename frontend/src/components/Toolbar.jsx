import React, { useRef } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Toggle } from "../components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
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
  Database,
} from "lucide-react";
import { useI18n } from "../hooks/useI18n";

const BACKEND = process.env.REACT_APP_BACKEND_URL;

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
}) => {
  const { t } = useI18n();
  const wsRef = useRef(null);
  const ankiRef = useRef(null);

  return (
    <div
      data-testid="toolbar"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-wrap items-center gap-2"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="import-text-button"
            size="icon"
            onClick={onOpenImport}
            className="rounded-full bg-primary hover:bg-primary/90 h-9 w-9"
          >
            <FileText className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("toolbar.importText")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="import-audio-button"
            size="icon"
            variant="outline"
            onClick={onOpenAudio}
            className="rounded-full h-9 w-9 border-accent/40 hover:border-accent"
          >
            <Mic className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("toolbar.audioToText")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <Button
              data-testid="edit-open-button"
              size="icon"
              variant="outline"
              onClick={onOpenEdit}
              disabled={!hasText}
              className="rounded-full h-9 w-9"
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{t("toolbar.edit")}</TooltipContent>
      </Tooltip>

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

        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Toggle
                data-testid="filter-marked-toggle"
                pressed={showMarkedOnly}
                onPressedChange={onToggleMarked}
                disabled={!hasText}
                className="rounded-full data-[state=on]:bg-[#FFC8C8] data-[state=on]:text-[#7A1C1C] h-9 w-9 p-0"
              >
                <Bookmark className="h-4 w-4" />
              </Toggle>
            </span>
          </TooltipTrigger>
          <TooltipContent>{t("toolbar.marked")}</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button data-testid="file-menu-button" variant="outline" size="icon" className="rounded-full h-9 w-9">
                  <FolderDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{t("toolbar.file")}</TooltipContent>
          </Tooltip>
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
            <DropdownMenuSeparator />
            <DropdownMenuItem
              data-testid="download-mongodb-item"
              onClick={() => window.open(`${BACKEND}/api/backup/mongodb`, "_blank")}
            >
              <Database className="h-4 w-4 mr-2" /> {t("toolbar.dbMongo")}
            </DropdownMenuItem>
            <DropdownMenuItem
              data-testid="download-mysql-item"
              onClick={() => window.open(`${BACKEND}/api/backup/mysql`, "_blank")}
            >
              <Database className="h-4 w-4 mr-2" /> {t("toolbar.dbMysql")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                data-testid="clear-button"
                variant="ghost"
                size="icon"
                onClick={onClear}
                disabled={!hasText}
                className="rounded-full h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{t("toolbar.clearTitle")}</TooltipContent>
        </Tooltip>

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
