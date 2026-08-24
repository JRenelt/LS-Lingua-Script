import { useEffect, useRef, useState, useCallback } from "react";

export function useTTS() {
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const utterRef = useRef(null);
  const keepAliveRef = useRef(null);

  const clearKeepAlive = () => {
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
  };

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const stop = useCallback(() => {
    clearKeepAlive();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  }, []);

  // Speak an ordered list of chunks ({ text }). Highlights are driven by
  // onstart (fires reliably per utterance) so read-along works across voices.
  const speakChunks = useCallback(
    (chunks, { rate = 0.9, pitch = 0.85, voiceURI, langCode, volume = 1, onChunkStart, onDone } = {}) => {
      if (!window.speechSynthesis || !chunks || !chunks.length) return;
      window.speechSynthesis.cancel();
      clearKeepAlive();
      const all = window.speechSynthesis.getVoices();
      let v = null;
      if (voiceURI) v = all.find((x) => x.voiceURI === voiceURI);
      if (!v && langCode) v = all.find((x) => x.lang && x.lang.toLowerCase().startsWith(langCode));
      const last = chunks.length - 1;
      chunks.forEach((chunk, idx) => {
        const u = new SpeechSynthesisUtterance(chunk.text);
        u.rate = rate;
        u.pitch = pitch;
        u.volume = Math.max(0, Math.min(1, volume));
        if (v) {
          u.voice = v;
          u.lang = v.lang;
        } else if (langCode) {
          u.lang = langCode;
        }
        u.onstart = () => onChunkStart && onChunkStart(idx);
        if (idx === last) {
          u.onend = () => {
            clearKeepAlive();
            setSpeaking(false);
            setPaused(false);
            onDone && onDone();
          };
        }
        utterRef.current = u;
        window.speechSynthesis.speak(u);
      });
      setSpeaking(true);
      setPaused(false);
      keepAliveRef.current = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      }, 9000);
    },
    []
  );

  const speak = useCallback((text, { rate = 0.9, pitch = 0.85, voiceURI, langCode, volume = 1, onBoundary } = {}) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    u.volume = Math.max(0, Math.min(1, volume));
    const all = window.speechSynthesis.getVoices();
    let v = null;
    if (voiceURI) v = all.find((x) => x.voiceURI === voiceURI);
    if (!v && langCode) v = all.find((x) => x.lang && x.lang.toLowerCase().startsWith(langCode));
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else if (langCode) {
      u.lang = langCode;
    }
    if (onBoundary) {
      u.onboundary = (e) => {
        if (e.name === "sentence") return;
        onBoundary(e.charIndex ?? 0, e.charLength ?? 0);
      };
    }
    u.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    u.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterRef.current = u;
    setSpeaking(true);
    setPaused(false);
    window.speechSynthesis.speak(u);
  }, []);

  // Fire-and-forget: speak a short word without changing play/pause UI state.
  const speakWord = useCallback((text, { rate = 0.9, pitch = 0.9, voiceURI, langCode, volume = 1 } = {}) => {
    if (!window.speechSynthesis || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    u.volume = Math.max(0, Math.min(1, volume));
    const all = window.speechSynthesis.getVoices();
    let v = null;
    if (voiceURI) v = all.find((x) => x.voiceURI === voiceURI);
    if (!v && langCode) v = all.find((x) => x.lang && x.lang.toLowerCase().startsWith(langCode));
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else if (langCode) {
      u.lang = langCode;
    }
    window.speechSynthesis.speak(u);
  }, []);

  const pauseResume = useCallback(() => {
    if (!window.speechSynthesis) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  }, []);

  return {
    voices,
    speaking,
    paused,
    speak,
    speakChunks,
    speakWord,
    stop,
    pauseResume,
    supported: typeof window !== "undefined" && !!window.speechSynthesis,
  };
}
