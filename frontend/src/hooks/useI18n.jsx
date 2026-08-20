import React, { createContext, useContext, useCallback, useEffect, useState } from "react";
import { translate } from "../lib/i18n";

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    if (typeof window === "undefined") return "de";
    return localStorage.getItem("lingua-ui-lang") || "de";
  });

  useEffect(() => {
    localStorage.setItem("lingua-ui-lang", lang);
    document.documentElement.lang = lang;
    // Block Google/Chrome auto-translate app-wide to avoid DOM mutation crashes.
    document.documentElement.setAttribute("translate", "no");
    document.documentElement.classList.add("notranslate");
  }, [lang]);

  const t = useCallback((key, params) => translate(lang, key, params), [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
