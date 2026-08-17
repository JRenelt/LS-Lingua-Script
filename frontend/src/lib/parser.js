// Tokenize text into word / punctuation / whitespace units.
// Each token: { id, raw, clean, isWord }

const WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ0-9'’-]+/u;

export function tokenize(text) {
  if (!text) return [];
  const tokens = [];
  // Split keeping punctuation attached-ish: iterate over segments
  const parts = text.split(/(\s+)/);
  let idx = 0;
  parts.forEach((part) => {
    if (part === "") return;
    if (/^\s+$/.test(part)) {
      tokens.push({ id: `sp-${idx++}`, raw: part, clean: "", isWord: false, isSpace: true });
      return;
    }
    // A "part" may be like: "Hello," or "\"World\"" -> split leading/trailing punctuation
    let remaining = part;
    while (remaining.length) {
      const m = remaining.match(WORD_RE);
      if (!m) {
        // all punctuation
        tokens.push({ id: `t-${idx++}`, raw: remaining, clean: "", isWord: false });
        break;
      }
      const start = m.index;
      if (start > 0) {
        tokens.push({ id: `t-${idx++}`, raw: remaining.slice(0, start), clean: "", isWord: false });
      }
      const word = m[0];
      tokens.push({ id: `t-${idx++}`, raw: word, clean: word.toLowerCase(), isWord: true });
      remaining = remaining.slice(start + word.length);
    }
  });
  return tokens;
}

// Build the sentence/context string around a given token index.
export function contextForIndex(tokens, index) {
  // find sentence boundaries (. ! ? or newline) around index
  let start = index;
  let end = index;
  const isBoundary = (t) => t && !t.isWord && /[.!?]/.test(t.raw);
  while (start > 0) {
    if (isBoundary(tokens[start - 1])) break;
    start--;
  }
  while (end < tokens.length - 1) {
    if (isBoundary(tokens[end])) {
      end++;
      break;
    }
    end++;
  }
  const slice = tokens.slice(start, end + 1);
  let str = slice.map((t) => t.raw).join("").trim();
  if (str.length < 3) str = tokens.slice(Math.max(0, index - 6), index + 7).map((t) => t.raw).join("").trim();
  return str;
}

export function plainText(tokens) {
  return tokens.map((t) => t.raw).join("");
}
