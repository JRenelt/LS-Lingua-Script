import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/hooks/useI18n";
import LinguaScript from "@/pages/LinguaScript";

function App() {
  return (
    <I18nProvider>
      {/* React 19 hoists these into <head> and manages them safely */}
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="apple-touch-icon" href="/logo.png" />
      {/* Prevent Chrome/Google auto-translate from mutating text nodes,
          which breaks React's DOM reconciliation (insertBefore NotFoundError). */}
      <meta name="google" content="notranslate" />
      <TooltipProvider delayDuration={200}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LinguaScript />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </I18nProvider>
  );
}

export default App;
