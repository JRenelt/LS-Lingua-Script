import React, { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Card } from "../components/ui/card";
import { Clipboard, Upload, BookOpen, Check } from "lucide-react";
import { toast } from "sonner";
import { SAMPLE_TEXTS } from "../lib/samples";
import { useI18n } from "../hooks/useI18n";

export const ImportDialog = ({ open, onOpenChange, onImport }) => {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const fileRef = useRef(null);

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setText((prev) => (prev ? prev + "\n" + clip : clip));
        toast.success(t("toast.pasted"));
      } else {
        toast.info(t("toast.clipEmpty"));
      }
    } catch {
      toast.error(t("toast.clipDenied"));
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result || ""));
      toast.success(t("toast.loaded", { name: file.name }));
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const apply = (value, lang, sampleTitle) => {
    const content = value ?? text;
    if (!content.trim()) {
      toast.error(t("toast.nothingImport"));
      return;
    }
    onImport(content.trim(), lang, sampleTitle);
    setText("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="import-dialog" className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-tight">{t("import.title")}</DialogTitle>
          <DialogDescription>
            {t("import.desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Button
            data-testid="import-clipboard-button"
            variant="outline"
            onClick={handlePaste}
            className="gap-2 rounded-full"
          >
            <Clipboard className="h-4 w-4" /> {t("import.paste")}
          </Button>
          <Button
            data-testid="import-file-button"
            variant="outline"
            onClick={() => fileRef.current?.click()}
            className="gap-2 rounded-full"
          >
            <Upload className="h-4 w-4" /> {t("import.uploadTxt")}
          </Button>
          <input
            ref={fileRef}
            data-testid="import-file-input"
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        <Textarea
          data-testid="import-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("import.placeholder")}
          className="min-h-[160px] font-body"
        />

        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" /> {t("import.samples")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_TEXTS.map((s) => (
              <Card
                key={s.title}
                data-testid={`sample-${s.lang.toLowerCase()}`}
                onClick={() => apply(s.text, s.lang, s.title)}
                className="p-3 cursor-pointer hover:border-accent transition-colors group"
              >
                <p className="text-[10px] uppercase tracking-wider text-accent font-semibold">{s.lang}</p>
                <p className="text-sm font-medium leading-tight">{s.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{s.text}</p>
              </Card>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button data-testid="import-apply-button" onClick={() => apply()} className="gap-2 rounded-full">
            <Check className="h-4 w-4" /> {t("import.load")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
