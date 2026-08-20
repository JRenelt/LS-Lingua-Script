import React, { useState, useCallback } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Loader2, Sparkles, Check, X, Zap, RefreshCw } from "lucide-react";
import { translateWord } from "../lib/api";
import { idbGet, idbSet, cacheKey } from "../lib/idbCache";
import { useI18n } from "../hooks/useI18n";

export const TranslationPopover = ({ token, index, context, value, settings, onSelect, onError }) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [custom, setCustom] = useState("");
  const [cached, setCached] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchSuggestions = useCallback(
    async (force = false) => {
      if (loading) return;
      if (fetched && !force) return;
      setLoading(true);
      const key = cacheKey(token.clean, settings.sourceLang, settings.targetLang, settings.provider);
      try {
        if (!force) {
          const hit = await idbGet(key);
          if (hit && hit.length) {
            setOptions(hit);
            setCached(true);
            setFetched(true);
            setLoading(false);
            return;
          }
        }
        const res = await translateWord({
          word: token.clean,
          context,
          sourceLang: settings.sourceLang,
          targetLang: settings.targetLang,
          provider: settings.provider,
        });
        const list = res.translations || [];
        setOptions(list);
        setCached(res.cached);
        setFetched(true);
        if (list.length) idbSet(key, list);
      } catch (e) {
        onError?.(e?.response?.data?.detail);
      } finally {
        setLoading(false);
      }
    },
    [token.clean, context, settings.sourceLang, settings.targetLang, settings.provider, loading, fetched, onError]
  );

  const handleOpenChange = (o) => {
    setOpen(o);
    if (o) {
      setCustom(value || "");
      if (!fetched) fetchSuggestions();
    }
  };

  const pick = (val) => {
    onSelect(val);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          data-testid={`translation-cell-${index}`}
          className={`translation-cell ${value ? "filled" : "empty"}`}
          title={value ? value : t("cell.addTranslation")}
        >
          {value || "···"}
        </button>
      </PopoverTrigger>
      <PopoverContent
        data-testid="translation-suggestion-popover"
        className="w-72 p-3"
        align="start"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="font-display font-semibold text-sm leading-none">{token.raw}</p>
            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" /> {t("pop.contextTranslation")}
              {cached && <span className="ml-1 text-emerald-500 flex items-center gap-0.5"><Zap className="h-2.5 w-2.5" /> {t("pop.cached")}</span>}
            </p>
          </div>
          <Button
            data-testid="translation-refetch-button"
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => fetchSuggestions(true)}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-4 text-muted-foreground text-sm gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("pop.translating")}
          </div>
        )}

        {!loading && (
          <div className="space-y-1 mb-2">
            {options.map((opt, i) => (
              <button
                key={i}
                data-testid={`translation-option-${i}`}
                onClick={() => pick(opt)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors flex items-center justify-between group ${
                  value === opt ? "bg-accent/15 text-accent font-medium" : "hover:bg-secondary"
                }`}
              >
                <span>{opt}</span>
                {i === 0 && <span className="text-[9px] uppercase tracking-wide text-accent/70">{t("pop.best")}</span>}
                {value === opt && <Check className="h-3.5 w-3.5 text-accent" />}
              </button>
            ))}
            {fetched && options.length === 0 && (
              <p className="text-xs text-muted-foreground py-2 text-center">{t("pop.noSuggestions")}</p>
            )}
          </div>
        )}

        <div className="flex gap-1.5 pt-1 border-t">
          <Input
            data-testid="translation-custom-input"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && custom.trim() && pick(custom.trim())}
            placeholder={t("pop.custom")}
            className="h-8 text-sm"
          />
          <Button
            data-testid="translation-custom-save"
            size="icon"
            className="h-8 w-8 shrink-0"
            disabled={!custom.trim()}
            onClick={() => pick(custom.trim())}
          >
            <Check className="h-4 w-4" />
          </Button>
          {value && (
            <Button
              data-testid="translation-clear-button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 shrink-0 text-destructive"
              onClick={() => pick("")}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
