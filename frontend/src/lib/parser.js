// Tokenize text into word / punctuation / whitespace units.
// Word tokens get stable ids based on their lowercase form + occurrence index,
// so translations & marks survive text edits / re-tokenization.

const WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ0-9'’-]+/u;

export function tokenize(text) {
  if (!text) return [];
  const tokens = [];
  const occ = {};
  const parts = text.split(/(\s+)/);
  let idx = 0;

  const pushWord = (word) => {
    const clean = word.toLowerCase();
    occ[clean] = (occ[clean] || 0) + 1;
    tokens.push({ id: `w:${clean}#${occ[clean]}`, raw: word, clean, isWord: true });
  };

  parts.forEach((part) => {
    if (part === "") return;
    if (/^\s+$/.test(part)) {
      tokens.push({ id: `sp-${idx++}`, raw: part, clean: "", isWord: false, isSpace: true });
      return;
    }
    let remaining = part;
    while (remaining.length) {
      const m = remaining.match(WORD_RE);
      if (!m) {
        tokens.push({ id: `t-${idx++}`, raw: remaining, clean: "", isWord: false });
        break;
      }
      const start = m.index;
      if (start > 0) {
        tokens.push({ id: `t-${idx++}`, raw: remaining.slice(0, start), clean: "", isWord: false });
      }
      pushWord(m[0]);
      remaining = remaining.slice(start + m[0].length);
    }
  });
  return tokens;
}

// Build the sentence/context string around a given token index.
export function contextForIndex(tokens, index) {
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

// Split tokens into sentences (arrays of tokens), breaking after . ! ?
export function splitSentences(tokens) {
  const sentences = [];
  let cur = [];
  const isBoundary = (t) => t && !t.isWord && /[.!?]/.test(t.raw);
  tokens.forEach((tk) => {
    cur.push(tk);
    if (isBoundary(tk)) {
      sentences.push(cur);
      cur = [];
    }
  });
  if (cur.length) sentences.push(cur);
  return sentences;
}
