import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export async function translateWord({ word, context, sourceLang, targetLang, provider }) {
  const res = await axios.post(`${API}/translate`, {
    word,
    context,
    source_lang: sourceLang,
    target_lang: targetLang,
    provider: provider || "openai",
  });
  return res.data;
}

export async function transcribeAudio(file, languageCode) {
  const fd = new FormData();
  fd.append("file", file);
  if (languageCode) fd.append("language", languageCode);
  const res = await axios.post(`${API}/transcribe`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.text;
}
