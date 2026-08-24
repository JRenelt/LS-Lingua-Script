import React from "react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { VolumeControl } from "./VolumeControl";
import { SpeedControl } from "./SpeedControl";
import { Moon, Sun, Settings, Play, Pause, Square, Cloud, CloudOff } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

export const Header = ({
  theme,
  onToggleTheme,
  onOpenSettings,
  onNewSheet,
  onPlay,
  onPause,
  onStop,
  speaking,
  paused,
  hasText,
  savedStatus,
  markedCount,
  translatedCount,
  volume,
  onVolumeChange,
  ttsRate,
  onRateChange,
}) => {
  const { t } = useI18n();
  return (
    <header
      data-testid="app-header"
      className="sticky top-0 z-40 brand-gradient text-white shadow-lg"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 mr-auto">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                data-testid="app-logo"
                onClick={onNewSheet}
                className="rounded-xl transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                aria-label={t("header.newSheet")}
              >
                <img
                  src="/logo.png"
                  alt="Lingua-script Logo"
                  className="h-9 w-9 rounded-xl ring-1 ring-white/20 shadow-sm object-cover"
                />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t("header.newSheet")}</TooltipContent>
          </Tooltip>
          <div className="leading-tight">
            <h1 className="font-display font-extrabold text-lg sm:text-xl tracking-tight">
              Lingua<span className="text-sky-300">-script</span>
            </h1>
            <p className="text-[10px] uppercase tracking-[0.18em] text-sky-200/80 font-medium">
              Interlinear Study Tool
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 mr-2">
          <Badge data-testid="stat-marked" variant="secondary" className="bg-white/10 text-sky-50 border-0 font-mono">
            {markedCount} {t("header.marked")}
          </Badge>
          <Badge data-testid="stat-translated" variant="secondary" className="bg-white/10 text-sky-50 border-0 font-mono">
            {translatedCount} {t("header.translated")}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5" data-testid="tts-controls">
          {!speaking ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  data-testid="tts-play-button"
                  size="icon"
                  variant="ghost"
                  disabled={!hasText}
                  onClick={onPlay}
                  className="text-white hover:bg-white/15 rounded-full"
                >
                  <Play className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("header.readAloud")}</TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Button
                data-testid="tts-pause-button"
                size="icon"
                variant="ghost"
                onClick={onPause}
                className="text-white hover:bg-white/15 rounded-full"
              >
                {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5 tts-pulse" />}
              </Button>
              <Button
                data-testid="tts-stop-button"
                size="icon"
                variant="ghost"
                onClick={onStop}
                className="text-white hover:bg-white/15 rounded-full"
              >
                <Square className="h-4 w-4" />
              </Button>
            </>
          )}

          <VolumeControl volume={volume} onChange={onVolumeChange} />
          <SpeedControl rate={ttsRate} onChange={onRateChange} />

          <div
            data-testid="save-status"
            className="hidden sm:flex items-center gap-1 text-[11px] text-sky-100/80 px-2 notranslate"
            translate="no"
            title="Auto-save"
          >
            {savedStatus === "saved" ? <Cloud className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
            <span>{savedStatus === "saved" ? t("header.saved") : "…"}</span>
          </div>

          <Button
            data-testid="theme-toggle-button"
            size="icon"
            variant="ghost"
            onClick={onToggleTheme}
            className="text-white hover:bg-white/15 rounded-full"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <Button
            data-testid="settings-open-button"
            size="icon"
            variant="ghost"
            onClick={onOpenSettings}
            className="text-white hover:bg-white/15 rounded-full"
          >
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
