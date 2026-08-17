import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/hooks/useI18n";
import LinguaScript from "@/pages/LinguaScript";

function App() {
  return (
    <I18nProvider>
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
