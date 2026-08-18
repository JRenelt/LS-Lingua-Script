"""Backend API tests for Lingua-script."""
import io
import os
import wave
import struct
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or "https://vocab-grid-1.preview.emergentagent.com"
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


def test_transcribe_missing_file():
    r = requests.post(f"{API}/transcribe", data={})
    # FastAPI missing UploadFile -> 422
    assert r.status_code in (400, 422)


def _assert_no_repr_leak(text: str):
    """Ensure the response text is NOT a Python object repr leak."""
    assert "TranscriptionResponse" not in text, f"Object repr leaked: {text!r}"
    assert "TranscriptionUsage" not in text, f"Object repr leaked: {text!r}"
    assert "usage=" not in text, f"Object repr leaked: {text!r}"


def test_transcribe_silent_wav_returns_empty_string():
    """BUG FIX: silent WAV must return {'text': ''}, NOT str(response) object repr."""
    wav_bytes = _make_wav_bytes()
    files = {"file": ("silent.wav", wav_bytes, "audio/wav")}
    r = requests.post(f"{API}/transcribe", files=files, timeout=90)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "text" in data
    assert isinstance(data["text"], str)
    _assert_no_repr_leak(data["text"])
    # Silent audio -> whisper returns empty or trivial. Must NOT be an object repr.
    assert len(data["text"]) < 50, f"Silent audio produced unexpectedly long text: {data['text']!r}"


def _generate_speech_mp3():
    """Generate a real speech MP3 saying 'Hello world, this is a test' via gTTS."""
    from gtts import gTTS
    import tempfile
    tts = gTTS("Hello world, this is a test", lang="en")
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
    tts.save(tmp.name)
    with open(tmp.name, "rb") as f:
        return f.read()


def test_transcribe_real_speech_returns_clean_text():
    """BUG FIX: real speech must return clean transcript text, no object repr."""
    try:
        mp3_bytes = _generate_speech_mp3()
    except Exception as e:
        pytest.skip(f"gTTS unavailable (no network?): {e}")
    files = {"file": ("hello.mp3", mp3_bytes, "audio/mpeg")}
    r = requests.post(f"{API}/transcribe", files=files, timeout=120)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "text" in data
    text = data["text"]
    assert isinstance(text, str)
    _assert_no_repr_leak(text)
    # Should contain at least one expected word
    low = text.lower()
    assert any(w in low for w in ["hello", "world", "test"]), f"Transcript missing expected words: {text!r}"


def test_transcribe_missing_file_returns_422():
    """BUG FIX: no file -> 422 validation error, NOT 500 crash."""
    r = requests.post(f"{API}/transcribe", data={})
    assert r.status_code == 422, f"Expected 422, got {r.status_code}: {r.text}"
