import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Mic, Square, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { transcribeAudio } from "../lib/api";
import { useI18n } from "../hooks/useI18n";

export const EditDialog = ({ open, onOpenChange, title, text, onSave, sourceLangCode }) => {
  const { t } = useI18n();
  const [localTitle, setLocalTitle] = useState(title || "");
  const [localText, setLocalText] = useState(text || "");
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const areaRef = useRef(null);
  const cursorRef = useRef((text || "").length);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    if (open) {
      setLocalTitle(title || "");
      setLocalText(text || "");
      cursorRef.current = (text || "").length;
    }
  }, [open, title, text]);

  const rememberCursor = () => {
    const el = areaRef.current;
    if (el) cursorRef.current = el.selectionStart ?? localText.length;
  };

  const insertAtCursor = (word) => {
    setLocalText((prev) => {
      const pos = cursorRef.current ?? prev.length;
      const before = prev.slice(0, pos);
      const after = prev.slice(pos);
      const needSpaceBefore = before && !/\s$/.test(before);
      const needSpaceAfter = after && !/^\s/.test(after);
      const insert = `${needSpaceBefore ? " " : ""}${word}${needSpaceAfter ? " " : ""}`;
      const next = before + insert + after;
      const newPos = (before + insert).length;
      cursorRef.current = newPos;
      setTimeout(() => {
        const el = areaRef.current;
        if (el) {
          el.focus();
          el.setSelectionRange(newPos, newPos);
        }
      }, 0);
      return next;
    });
  };

  const doTranscribe = async (file) => {
    setLoading(true);
    try {
      const res = await transcribeAudio(file, sourceLangCode);
      const word = (res || "").trim().replace(/\s+/g, " ");
      if (word) {
        insertAtCursor(word);
        toast.success(t("edit.inserted"));
      } else {
        toast.info(t("toast.noSpeech"));
      }
    } catch (e) {
      toast.error(e?.response?.data?.detail || t("toast.transcribeFail"));
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    rememberCursor();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "word.webm", { type: "audio/webm" });
        stream.getTracks().forEach((tr) => tr.stop());
        doTranscribe(file);
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      toast.error(t("toast.micDenied"));
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
  };

  const save = () => {
    onSave(localTitle.trim(), localText);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="edit-dialog" className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-tight">{t("edit.title")}</DialogTitle>
          <DialogDescription>{t("edit.desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("edit.titleLabel")}</Label>
            <Input
              data-testid="edit-title-input"
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              placeholder={t("toolbar.titlePlaceholder")}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>{t("edit.textLabel")}</Label>
              {!recording ? (
                <Button
                  data-testid="edit-mic-button"
                  size="sm"
                  variant="outline"
                  className="rounded-full gap-1.5 h-8"
                  disabled={loading}
                  onClick={startRecording}
                >
                  <Mic className="h-3.5 w-3.5" /> {t("edit.insertMic")}
                </Button>
              ) : (
                <Button
                  data-testid="edit-mic-stop-button"
                  size="sm"
                  variant="destructive"
                  className="rounded-full gap-1.5 h-8"
                  onClick={stopRecording}
                >
                  <Square className="h-3.5 w-3.5" /> {t("audio.stop")}
                </Button>
              )}
            </div>
            <Textarea
              data-testid="edit-textarea"
              ref={areaRef}
              value={localText}
              onChange={(e) => setLocalText(e.target.value)}
              onSelect={rememberCursor}
              onKeyUp={rememberCursor}
              onClick={rememberCursor}
              className="min-h-[220px] font-body"
              placeholder={t("import.placeholder")}
            />
            {loading && (
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("audio.transcribing")}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Button data-testid="edit-save-button" onClick={save} className="rounded-full gap-2">
              <Check className="h-4 w-4" /> {t("edit.save")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
