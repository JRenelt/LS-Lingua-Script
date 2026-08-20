import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Slider } from "../components/ui/slider";
import { Switch } from "../components/ui/switch";
import { Separator } from "../components/ui/separator";
import { Badge } from "../components/ui/badge";
import { LANGUAGES } from "../lib/samples";
import { UI_LANGS } from "../lib/i18n";
import { Volume2, Globe } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

const PROVIDERS = [
  { value: "openai", key: "provider.openai", enabled: true },
  { value: "libre", key: "provider.libre", enabled: true },
  { value: "deepl", name: "DeepL", enabled: false },
  { value: "google", name: "Google Translate", enabled: false },
];

export const SettingsDialog = ({ open, onOpenChange, settings, onChange, voices, onPreviewVoice }) => {
  const { t, lang, setLang } = useI18n();
  const set = (patch) => onChange({ ...settings, ...patch });
  const providerLabel = (p) => (p.key ? t(p.key) : `${p.name} ${t("provider.soon")}`);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="settings-dialog" className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-tight">{t("settings.title")}</DialogTitle>
          <DialogDescription>{t("settings.desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-accent" /> {t("settings.interfaceLang")}</Label>
            <div data-testid="setting-ui-lang" className="grid grid-cols-2 gap-2">
              {UI_LANGS.map((l) => (
                <button
                  key={l.code}
                  data-testid={`ui-lang-${l.code}`}
                  onClick={() => setLang(l.code)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                    lang === l.code
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border hover:border-accent/50"
                  }`}
                >
                  <span className="text-xl leading-none">{l.flag}</span>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("settings.sourceLang")}</Label>
              <Select value={settings.sourceLang} onValueChange={(v) => set({ sourceLang: v })}>
                <SelectTrigger data-testid="setting-source-lang"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.name}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("settings.targetLang")}</Label>
              <Select value={settings.targetLang} onValueChange={(v) => set({ targetLang: v })}>
                <SelectTrigger data-testid="setting-target-lang"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.name}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("settings.engine")}</Label>
            <Select value={settings.provider} onValueChange={(v) => set({ provider: v })}>
              <SelectTrigger data-testid="setting-provider"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((p) => (
                  <SelectItem key={p.value} value={p.value} disabled={!p.enabled}>{providerLabel(p)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-accent" />
            <p className="font-display font-semibold text-sm">{t("settings.tts")}</p>
          </div>

          <div className="space-y-1.5">
            <Label>{t("settings.voice")}</Label>
            <Select
              value={settings.voiceURI || "auto"}
              onValueChange={(v) => set({ voiceURI: v === "auto" ? "" : v })}
            >
              <SelectTrigger data-testid="setting-voice"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-56">
                <SelectItem value="auto">{t("settings.voiceAuto")}</SelectItem>
                {voices.map((v) => (
                  <SelectItem key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>{t("settings.speed")}</Label>
              <span className="text-xs font-mono text-muted-foreground">{settings.ttsRate.toFixed(2)}×</span>
            </div>
            <Slider
              data-testid="setting-tts-rate"
              min={0.5} max={1.5} step={0.05}
              value={[settings.ttsRate]}
              onValueChange={([v]) => set({ ttsRate: v })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>{t("settings.pitch")} <span className="text-muted-foreground font-normal">{t("settings.pitchHint")}</span></Label>
              <span className="text-xs font-mono text-muted-foreground">{settings.ttsPitch.toFixed(2)}</span>
            </div>
            <Slider
              data-testid="setting-tts-pitch"
              min={0.5} max={1.3} step={0.05}
              value={[settings.ttsPitch]}
              onValueChange={([v]) => set({ ttsPitch: v })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>{t("settings.volume")}</Label>
              <span className="text-xs font-mono text-muted-foreground">{Math.round((settings.ttsVolume ?? 1) * 100)}%</span>
            </div>
            <Slider
              data-testid="setting-tts-volume"
              min={0} max={1} step={0.05}
              value={[settings.ttsVolume ?? 1]}
              onValueChange={([v]) => set({ ttsVolume: v })}
            />
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label>{t("settings.fontSize")}</Label>
            <Select value={settings.fontSize} onValueChange={(v) => set({ fontSize: v })}>
              <SelectTrigger data-testid="setting-font-size"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sm">{t("settings.small")}</SelectItem>
                <SelectItem value="md">{t("settings.medium")}</SelectItem>
                <SelectItem value="lg">{t("settings.large")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>{t("settings.autosave")}</Label>
              <p className="text-xs text-muted-foreground">{t("settings.autosaveHint")}</p>
            </div>
            <Switch
              data-testid="setting-autosave"
              checked={settings.autosave}
              onCheckedChange={(v) => set({ autosave: v })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>{t("settings.a11y")}</Label>
              <p className="text-xs text-muted-foreground">{t("settings.a11yHint")}</p>
            </div>
            <Switch
              data-testid="setting-a11y"
              checked={!!settings.a11y}
              onCheckedChange={(v) => set({ a11y: v })}
            />
          </div>

          <Badge variant="outline" className="w-full justify-center py-1.5 font-normal text-muted-foreground">
            {t("settings.cacheNote")}
          </Badge>
        </div>
      </DialogContent>
    </Dialog>
  );
};
