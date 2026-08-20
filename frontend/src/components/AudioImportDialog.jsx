import React, { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Mic, Square, Upload, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { transcribeAudio } from "../lib/api";
import { useI18n } from "../hooks/useI18n";

export const AudioImportDialog = ({ open, onOpenChange, onTranscribed, onError, sourceLangCode }) => {
  const { t } = useI18n();
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState("");
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const fileRef = useRef(null);

  const doTranscribe = async (file) => {
    setLoading(true);
    setTranscript("");
    try {
      const text = await transcribeAudio(file, sourceLangCode);
      setTranscript(text || "");
      if (text) toast.success(t("toast.transcribed"));
      else toast.info(t("toast.noSpeech"));
    } catch (e) {
      toast.error(e?.response?.data?.detail || t("toast.transcribeFail"));
      onError?.(e?.response?.data?.detail);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "recording.webm", { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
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

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) doTranscribe(file);
    e.target.value = "";
  };

  const apply = () => {
    if (!transcript.trim()) return;
    onTranscribed(transcript.trim());
    setTranscript("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="audio-dialog" className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-tight">{t("audio.title")}</DialogTitle>
          <DialogDescription>
            {t("audio.desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          <div
            className={`h-24 w-24 rounded-full flex items-center justify-center transition-all ${
              recording ? "bg-red-500/15 ring-4 ring-red-400/40" : "bg-accent/10 ring-2 ring-accent/20"
            }`}
          >
            {recording ? (
              <Mic className="h-10 w-10 text-red-500 tts-pulse" />
            ) : (
              <Mic className="h-10 w-10 text-accent" />
            )}
          </div>

          <div className="flex gap-2">
            {!recording ? (
              <Button
                data-testid="audio-record-button"
                onClick={startRecording}
                disabled={loading}
                className="rounded-full gap-2"
              >
                <Mic className="h-4 w-4" /> {t("audio.record")}
              </Button>
            ) : (
              <Button
                data-testid="audio-stop-record-button"
                onClick={stopRecording}
                variant="destructive"
                className="rounded-full gap-2"
              >
                <Square className="h-4 w-4" /> {t("audio.stop")}
              </Button>
            )}
            <Button
              data-testid="audio-upload-button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={loading || recording}
              className="rounded-full gap-2"
            >
              <Upload className="h-4 w-4" /> {t("audio.upload")}
            </Button>
            <input
              ref={fileRef}
              data-testid="audio-upload-input"
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a"
              className="hidden"
              onChange={handleFile}
            />
          </div>

          {loading && (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("audio.transcribing")}
            </p>
          )}

          {transcript && (
            <div className="w-full" data-testid="audio-transcript">
              <p className="text-xs font-medium text-muted-foreground mb-1">{t("audio.transcript")}</p>
              <div className="max-h-40 overflow-auto text-sm bg-secondary rounded-lg p-3 leading-relaxed">
                {transcript}
              </div>
              <Button data-testid="audio-apply-button" onClick={apply} className="w-full mt-3 rounded-full gap-2">
                <Check className="h-4 w-4" /> {t("audio.load")}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
