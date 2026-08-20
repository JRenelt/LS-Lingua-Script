import React from "react";
import { AlertTriangle, X } from "lucide-react";
import { useI18n } from "../hooks/useI18n";

export const ErrorBanner = ({ message, onDismiss }) => {
  const { t } = useI18n();
  if (!message) return null;
  return (
    <div
      data-testid="error-banner"
      role="alert"
      className="max-w-7xl mx-auto px-4 sm:px-6 mt-3"
    >
      <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive px-4 py-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span className="text-sm flex-1">{message}</span>
        <button
          data-testid="error-banner-dismiss"
          onClick={onDismiss}
          title={t("error.dismiss")}
          className="shrink-0 rounded-full p-1 hover:bg-destructive/15 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
