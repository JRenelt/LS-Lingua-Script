"""Backend API tests for Lingua-script."""
import io
import os
import wave
import struct
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or "https://lingua-translate-14.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---- Health ----
def test_root_health(api_client):
    r = api_client.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert "message" in data
    assert "Lingua" in data["message"]


# ---- Translate ----
def test_translate_basic(api_client):
    payload = {
        "word": "light",
        "context": "He lit the great lamp.",
        "source_lang": "English",
        "target_lang": "German",
    }
    r = api_client.post(f"{API}/translate", json=payload, timeout=60)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["word"] == "light"
    assert isinstance(data["translations"], list)
    assert 2 <= len(data["translations"]) <= 5
    assert all(isinstance(t, str) and t.strip() for t in data["translations"])


def test_translate_cached(api_client):
    payload = {
        "word": "cachedword_test_xyz",
        "context": "This is a cached word test xyz.",
        "source_lang": "English",
        "target_lang": "German",
    }
    r1 = api_client.post(f"{API}/translate", json=payload, timeout=60)
    assert r1.status_code == 200
    d1 = r1.json()
    r2 = api_client.post(f"{API}/translate", json=payload, timeout=60)
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["cached"] is True
    assert d2["translations"] == d1["translations"]


def test_translate_punctuation_stripped(api_client):
    """Word with punctuation should be cleaned; result equivalent to plain word."""
    plain = {
        "word": "light",
        "context": "He lit the great lamp.",
        "source_lang": "English",
        "target_lang": "German",
    }
    punc = {**plain, "word": "light,"}
    r_plain = api_client.post(f"{API}/translate", json=plain, timeout=60)
    r_punc = api_client.post(f"{API}/translate", json=punc, timeout=60)
    assert r_plain.status_code == 200
    assert r_punc.status_code == 200
    # cached should match since key is stripped/lowercased
    assert r_punc.json()["translations"] == r_plain.json()["translations"]


# ---- Transcribe ----
def _make_wav_bytes():
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        # 0.3s of silence-ish
        frames = b"".join(struct.pack("<h", 0) for _ in range(4800))
        w.writeframes(frames)
    return buf.getvalue()


# ---- Translate: LibreTranslate provider ----
def test_translate_libre_or_graceful_502(api_client):
    """LibreTranslate via public mirror. Success (200) OR graceful 502 with JSON detail are acceptable."""
    payload = {
        "word": "house",
        "context": "A small house.",
        "source_lang": "English",
        "target_lang": "German",
        "provider": "libre",
    }
    r = api_client.post(f"{API}/translate", json=payload, timeout=60)
    assert r.status_code in (200, 502), r.text
    data = r.json()
    if r.status_code == 200:
        assert data["word"] == "house"
        assert isinstance(data["translations"], list)
        assert len(data["translations"]) >= 1
        assert all(isinstance(t, str) and t.strip() for t in data["translations"])
    else:
        # graceful error
        assert "detail" in data
        assert "LibreTranslate" in data["detail"] or "nicht erreichbar" in data["detail"]


# ---- Transcribe: oversize rejection ----
def test_transcribe_oversize_rejected():
    """Files > 25MB should be rejected with 413."""
    big = b"\x00" * (26 * 1024 * 1024)
    files = {"file": ("big.wav", big, "audio/wav")}
    r = requests.post(f"{API}/transcribe", files=files, timeout=60)
    assert r.status_code == 413, r.text


def test_transcribe_missing_file():
    r = requests.post(f"{API}/transcribe", data={})
    # FastAPI missing UploadFile -> 422
    assert r.status_code in (400, 422)


def test_transcribe_with_audio():
    wav_bytes = _make_wav_bytes()
    files = {"file": ("test.wav", wav_bytes, "audio/wav")}
    r = requests.post(f"{API}/transcribe", files=files, timeout=60)
    # Whisper may return empty text for silence, but should not 500.
    assert r.status_code in (200, 502), r.text
    if r.status_code == 200:
        data = r.json()
        assert "text" in data
        assert isinstance(data["text"], str)
