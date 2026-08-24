from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import json
import logging
import re
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
LIBRETRANSLATE_URL = os.environ.get('LIBRETRANSLATE_URL', 'https://translate.disroot.org').rstrip('/')
LIBRETRANSLATE_FALLBACKS = [
    'https://translate.disroot.org',
    'https://translate.argosopentech.com',
    'https://lt.vern.cc',
]

LANG_CODE = {
    "english": "en", "german": "de", "french": "fr", "spanish": "es", "italian": "it",
    "portuguese": "pt", "dutch": "nl", "russian": "ru", "latin": "la", "greek": "el",
    "swedish": "sv", "polish": "pl", "turkish": "tr", "japanese": "ja", "chinese": "zh",
    "arabic": "ar",
}


def _lang_code(name: str) -> str:
    key = (name or "").strip().lower()
    return LANG_CODE.get(key, (name or "en")[:2].lower())

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class TranslateRequest(BaseModel):
    word: str
    context: str = ""
    source_lang: str = "English"
    target_lang: str = "German"
    provider: str = "openai"


class TranslateResponse(BaseModel):
    word: str
    translations: List[str]
    cached: bool = False


def _clean_word(w: str) -> str:
    return re.sub(r"^[^\wäöüÄÖÜßàâçéèêëîïôûùüÿñæœ]+|[^\wäöüÄÖÜßàâçéèêëîïôûùüÿñæœ]+$", "", w, flags=re.UNICODE).lower()


def _parse_candidates(raw: str) -> List[str]:
    if not raw:
        return []
    text = raw.strip()
    text = re.sub(r"^```(json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    try:
        data = json.loads(text)
        if isinstance(data, dict) and "translations" in data:
            items = data["translations"]
        elif isinstance(data, list):
            items = data
        else:
            items = list(data.values())[0] if data else []
        out = [str(x).strip() for x in items if str(x).strip()]
        seen, res = set(), []
        for x in out:
            k = x.lower()
            if k not in seen:
                seen.add(k)
                res.append(x)
        return res[:5]
    except Exception:
        parts = re.split(r"[,\n;|]+", text)
        return [p.strip(" .\"'") for p in parts if p.strip(" .\"'")][:5]


@api_router.get("/")
async def root():
    return {"message": "Lingua-script API"}


def _iso_to_mysql_dt(iso: str) -> str:
    if not iso:
        return "NULL"
    try:
        dt = datetime.fromisoformat(str(iso).replace("Z", "+00:00")).astimezone(timezone.utc)
        return "'" + dt.strftime("%Y-%m-%d %H:%M:%S") + "'"
    except Exception:
        return "NULL"


def _sql_esc(s: str) -> str:
    return str(s).replace("\\", "\\\\").replace("'", "''")


@api_router.get("/backup/mongodb")
async def backup_mongodb():
    """Live-Backup der MongoDB-Sammlung translation_cache als JSON-Download."""
    docs = await db.translation_cache.find().to_list(100000)
    for d in docs:
        d["_id"] = {"$oid": str(d["_id"])}
    payload = json.dumps(docs, ensure_ascii=False, indent=2)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    return Response(
        content=payload,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="linguascript_mongodb_{stamp}.json"'},
    )


@api_router.get("/backup/mysql")
async def backup_mysql():
    """Live-Export als MySQL-Dump (Struktur + Daten) der translation_cache."""
    docs = await db.translation_cache.find().to_list(100000)
    stamp_h = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    lines = [
        "-- Lingua-script - MySQL-Struktur & Daten (aus MongoDB translation_cache)",
        f"-- Erzeugt: {stamp_h} UTC",
        f"-- Datensaetze: {len(docs)}",
        "",
        "SET NAMES utf8mb4;",
        "SET time_zone = '+00:00';",
        "",
        "CREATE DATABASE IF NOT EXISTS `lingua_script` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
        "USE `lingua_script`;",
        "",
        "DROP TABLE IF EXISTS `translation_cache`;",
        "CREATE TABLE `translation_cache` (",
        "  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,",
        "  `cache_key` VARCHAR(255) NOT NULL,",
        "  `word` VARCHAR(255) NOT NULL,",
        "  `source_lang` VARCHAR(64) NOT NULL,",
        "  `target_lang` VARCHAR(64) NOT NULL,",
        "  `translations` JSON NOT NULL,",
        "  `updated_at` DATETIME NULL,",
        "  PRIMARY KEY (`id`),",
        "  UNIQUE KEY `uq_cache_key` (`cache_key`),",
        "  KEY `idx_word` (`word`)",
        ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",
        "",
    ]
    for d in docs:
        key = _sql_esc(d.get("key", ""))
        word = _sql_esc(d.get("word", ""))
        src = _sql_esc(d.get("source_lang", ""))
        tgt = _sql_esc(d.get("target_lang", ""))
        tr = _sql_esc(json.dumps(d.get("translations", []), ensure_ascii=False))
        upd = _iso_to_mysql_dt(d.get("updated_at", ""))
        lines.append(
            "INSERT INTO `translation_cache` "
            "(`cache_key`,`word`,`source_lang`,`target_lang`,`translations`,`updated_at`) VALUES "
            f"('{key}','{word}','{src}','{tgt}','{tr}',{upd});"
        )
    lines.append("")
    payload = "\n".join(lines)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    return Response(
        content=payload,
        media_type="application/sql",
        headers={"Content-Disposition": f'attachment; filename="linguascript_mysql_{stamp}.sql"'},
    )


async def _translate_libre(word: str, req: "TranslateRequest") -> List[str]:
    src = _lang_code(req.source_lang)
    tgt = _lang_code(req.target_lang)
    if src == tgt:
        return [word]

    endpoints = []
    for u in [LIBRETRANSLATE_URL, *LIBRETRANSLATE_FALLBACKS]:
        u = u.rstrip('/')
        if u and u not in endpoints:
            endpoints.append(u)

    last_err = None
    async with httpx.AsyncClient(timeout=httpx.Timeout(15.0, connect=5.0)) as http:
        for base in endpoints:
            try:
                resp = await http.post(
                    f"{base}/translate",
                    json={"q": word, "source": src, "target": tgt, "format": "text"},
                )
                resp.raise_for_status()
                data = resp.json()
                text = data.get("translatedText")
                if isinstance(text, str) and text.strip():
                    return [text.strip()]
                last_err = "empty translation"
            except (httpx.HTTPError, ValueError) as e:
                last_err = str(e)
                continue

    logger.error(f"LibreTranslate error (all mirrors failed): {last_err}")
    raise HTTPException(status_code=502, detail="Übersetzungsdienst (LibreTranslate) nicht erreichbar")


@api_router.post("/translate", response_model=TranslateResponse)
async def translate(req: TranslateRequest):
    clean = _clean_word(req.word)
    if not clean:
        return TranslateResponse(word=req.word, translations=[], cached=False)

    cache_key = f"{clean}|{req.source_lang.lower()}|{req.target_lang.lower()}|{req.provider.lower()}"
    existing = await db.translation_cache.find_one({"key": cache_key}, {"_id": 0})
    if existing and existing.get("translations"):
        return TranslateResponse(word=req.word, translations=existing["translations"], cached=True)

    if req.provider == "libre":
        candidates = await _translate_libre(clean, req)
    else:
        if not EMERGENT_LLM_KEY:
            raise HTTPException(status_code=500, detail="LLM key not configured")

        system_message = (
            "You are an expert bilingual lexicographer helping a language learner. "
            "You translate a SINGLE source word as it is used inside a given sentence (context). "
            "You always return between 2 and 4 short translation options in the target language, "
            "ordered by how well they fit the context (best first). "
            "Return ONLY valid JSON of the form {\"translations\": [\"...\", \"...\"]} with no extra text."
        )
        prompt = (
            f"Source language: {req.source_lang}\n"
            f"Target language: {req.target_lang}\n"
            f"Sentence/context: \"{req.context or req.word}\"\n"
            f"Translate the single word \"{clean}\" as used in this sentence. "
            f"Give the most likely meaning first."
        )

        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"translate-{cache_key}",
                system_message=system_message,
            ).with_model("openai", "gpt-5.4")
            raw = await chat.send_message(UserMessage(text=prompt))
        except Exception as e:
            logger.error(f"Translation LLM error: {e}")
            raise HTTPException(status_code=502, detail=f"Translation failed: {e}")

        candidates = _parse_candidates(raw if isinstance(raw, str) else str(raw))
        if not candidates:
            candidates = [str(raw).strip()] if raw else []

    if candidates:
        await db.translation_cache.update_one(
            {"key": cache_key},
            {"$set": {
                "key": cache_key,
                "word": clean,
                "source_lang": req.source_lang,
                "target_lang": req.target_lang,
                "translations": candidates,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }},
            upsert=True,
        )

    return TranslateResponse(word=req.word, translations=candidates, cached=False)


@api_router.post("/transcribe")
async def transcribe(file: UploadFile = File(...), language: Optional[str] = Form(None)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")

    contents = await file.read()
    if len(contents) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio file exceeds 25 MB limit")

    buffer = io.BytesIO(contents)
    buffer.name = file.filename or "audio.mp3"

    try:
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        kwargs = {"file": buffer, "model": "whisper-1", "response_format": "json"}
        if language:
            kwargs["language"] = language
        response = await stt.transcribe(**kwargs)
        text = getattr(response, "text", None) or str(response)
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=502, detail=f"Transcription failed: {e}")

    return {"text": text}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
