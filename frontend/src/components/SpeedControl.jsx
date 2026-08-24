import React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Button } from "../components/ui/button";
import { Slider } from "../components/ui/slider";
import { Gauge } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

const PRESETS = [0.75, 1, 1.25, 1.5];

export const SpeedControl = ({ rate, onChange }) => {
  const { t } = useI18n();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          data-testid="speed-control-button"
          size="sm"
          variant="ghost"
          className="text-white hover:bg-white/15 rounded-full gap-1.5 px-2.5"
          title={t("header.speed")}
        >
          <Gauge className="h-4 w-4" />
          <span className="text-xs font-mono notranslate" translate="no">
            {rate.toFixed(2)}×
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent data-testid="speed-popover" className="w-64 p-4" align="end">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">{t("header.speed")}</span>
          <span className="text-xs font-mono text-muted-foreground">{rate.toFixed(2)}×</span>
        </div>
        <Slider
          data-testid="speed-slider"
          min={0.5}
          max={2}
          step={0.05}
          value={[rate]}
          onValueChange={([v]) => onChange(v)}
        />
        <div className="grid grid-cols-4 gap-1.5 mt-4">
          {PRESETS.map((p) => (
            <Button
              key={p}
              data-testid={`speed-preset-${p}`}
              size="sm"
              variant={Math.abs(rate - p) < 0.001 ? "default" : "outline"}
              className="rounded-full h-7 text-xs font-mono px-0"
              onClick={() => onChange(p)}
            >
              {p}×
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};
