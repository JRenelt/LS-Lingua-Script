import React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Button } from "../components/ui/button";
import { Slider } from "../components/ui/slider";
import { Volume2, Volume1, VolumeX } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

export const VolumeControl = ({ volume, onChange }) => {
  const { t } = useI18n();
  const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          data-testid="volume-control-button"
          size="icon"
          variant="ghost"
          className="text-white hover:bg-white/15 rounded-full"
          title={t("header.volume")}
        >
          <Icon className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent data-testid="volume-popover" className="w-56 p-4" align="end">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">{t("header.volume")}</span>
          <span className="text-xs font-mono text-muted-foreground">{Math.round(volume * 100)}%</span>
        </div>
        <Slider
          data-testid="volume-slider"
          min={0}
          max={1}
          step={0.05}
          value={[volume]}
          onValueChange={([v]) => onChange(v)}
        />
      </PopoverContent>
    </Popover>
  );
};
