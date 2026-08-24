import React from "react";
import { contextForIndex } from "../lib/parser";
import { TranslationPopover } from "./TranslationPopover";
import { useI18n } from "../hooks/useI18n";

const SIZE_CLASS = { sm: "text-sm", md: "text-base", lg: "text-lg" };

export const InterlinearGrid = ({
  tokens,
  translations,
  marked,
  settings,
  search,
  showMarkedOnly,
  onToggleMark,
  onSetTranslation,
  onError,
  spokenWordId,
  spokenSentenceIds,
}) => {
  const { t } = useI18n();
  const q = (search || "").trim().toLowerCase();
  const sizeClass = SIZE_CLASS[settings.fontSize] || "text-base";
  const spokenRef = React.useRef(null);
  const sentenceSet = React.useMemo(() => new Set(spokenSentenceIds || []), [spokenSentenceIds]);

  React.useEffect(() => {
    if (spokenWordId && spokenRef.current) {
      spokenRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [spokenWordId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
      <div data-testid="interlinear-grid" className="interlinear-flow reveal-in">
        {tokens.map((token, i) => {
          if (token.isSpace) {
            if (token.raw.includes("\n")) {
              return <div key={token.id} className="word-unit spacer" />;
            }
            return null;
          }

          if (!token.isWord) {
            return (
              <div key={token.id} className="word-unit" data-testid={`punct-unit-${i}`}>
                <span className={`source-word punct ${sizeClass}`}>{token.raw}</span>
                <span className="translation-cell empty" style={{ borderStyle: "none", cursor: "default" }} />
              </div>
            );
          }

          const isMarked = !!marked[token.id];
          const value = translations[token.id] || "";
          const matches = q && token.clean.includes(q);
          const dim = showMarkedOnly && !isMarked;
          const isSpoken = spokenWordId === token.id;
          const inSentence = sentenceSet.has(token.id);

          return (
            <div
              key={token.id}
              className="word-unit"
              style={{ opacity: dim ? 0.22 : 1, transition: "opacity 0.2s" }}
            >
              <button
                ref={isSpoken ? spokenRef : null}
                data-testid={`source-word-cell-${i}`}
                onClick={() => onToggleMark(token.id, token.raw)}
                className={`source-word ${sizeClass} ${isMarked ? "marked" : ""} ${inSentence && !isSpoken ? "speaking-sentence" : ""} ${isSpoken ? "speaking-word" : ""}`}
                style={matches ? { outline: "2px solid #facc15", outlineOffset: "1px" } : undefined}
                title={t("word.markTitle")}
              >
                {token.raw}
              </button>
              <TranslationPopover
                token={token}
                index={i}
                context={contextForIndex(tokens, i)}
                value={value}
                settings={settings}
                onSelect={(val) => onSetTranslation(token.id, val)}
                onError={onError}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
