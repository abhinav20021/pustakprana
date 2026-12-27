"""
PustakAI Model Server (FastAPI + BharatGen Patram 1.5 7B + Sarvam AI Voice + pyngrok)
Designed to run on a Kaggle T4 GPU (16 GB VRAM) or Colab GPU.

Environment variables:
  PATRAM_MODEL_ID  Default: "bharatgenai/Patram1.5-7B"
                   T4 5GB fallback: "kb231000/Patram1.5-7B-WSP-IndicDoc"
  LOAD_IN_4BIT     "true" (default when running base Patram1.5-7B on <=16GB VRAM) or "false"
  SARVAM_API_KEY   Optional Sarvam AI subscription key (can also be sent via X-Sarvam-Key header)
  NGROK_AUTHTOKEN  Your ngrok authtoken (required only if ENABLE_NGROK=true)
  ENABLE_NGROK     "true" or "false" (default: "true")
  PORT             Default: 8000
  HF_TOKEN         Optional Hugging Face token if the repo is gated
"""

from __future__ import annotations

import asyncio
import base64
import io
import json
import os
import re
import time
from typing import Any, Optional

import httpx
import torch
import uvicorn
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageFilter, ImageStat
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
MODEL_ID = os.getenv("PATRAM_MODEL_ID", "bharatgenai/Patram1.5-7B").strip()
LOAD_IN_4BIT_ENV = os.getenv("LOAD_IN_4BIT", "auto").strip().lower()
PORT = int(os.getenv("PORT", "8000"))
ENABLE_NGROK = os.getenv("ENABLE_NGROK", "true").strip().lower() == "true"
NGROK_AUTHTOKEN = os.getenv("NGROK_AUTHTOKEN", "").strip()
HF_TOKEN = os.getenv("HF_TOKEN", "").strip() or None
SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "").strip()

SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
SARVAM_TTS_MAX_CHARS = 2400  # Safety margin under Sarvam's 2,500-char limit

app = FastAPI(title="PustakAI Patram 1.5 + Sarvam Voice Server", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Runtime state
_processor = None
_model = None
_model_ready = False
_device_info = "cpu"
_vram_gb = 0.0
_gpu_lock = asyncio.Lock()


# ---------------------------------------------------------------------------
# Model Loading
# ---------------------------------------------------------------------------
def _should_use_4bit() -> bool:
    if LOAD_IN_4BIT_ENV in ("true", "1", "yes"):
        return True
    if LOAD_IN_4BIT_ENV in ("false", "0", "no"):
        return False
    # Auto: use 4-bit only for the full ~15.5 GB base model on <= 18 GB GPUs (e.g. Kaggle T4)
    if "wsp" in MODEL_ID.lower():
        return False
    if torch.cuda.is_available():
        total_gb = torch.cuda.get_device_properties(0).total_memory / (1024**3)
        return total_gb <= 18.0
    return False


def load_patram_model() -> None:
    global _processor, _model, _model_ready, _device_info, _vram_gb
    if _model_ready:
        return

    from transformers import AutoModelForCausalLM, AutoProcessor

    try:
        from transformers import AutoModelForImageTextToText
    except ImportError:
        AutoModelForImageTextToText = None

    has_cuda = torch.cuda.is_available()
    if has_cuda:
        props = torch.cuda.get_device_properties(0)
        _device_info = props.name
        _vram_gb = round(props.total_memory / (1024**3), 2)
        cc = torch.cuda.get_device_capability(0)
        dtype = torch.bfloat16 if cc >= (8, 0) else torch.float16
    else:
        _device_info = "cpu"
        _vram_gb = 0.0
        dtype = torch.float32

    use_4bit = has_cuda and _should_use_4bit()
    # Keep the entire 4-bit (~5.5 GB) model on GPU 0 so accelerate never offloads vision_tower to CPU
    load_kwargs: dict[str, Any] = {
        "trust_remote_code": True,
        "device_map": {"": 0} if (has_cuda and use_4bit) else ("auto" if has_cuda else None),
        "token": HF_TOKEN,
    }

    if use_4bit:
        from transformers import BitsAndBytesConfig

        print(f"[PustakAI] Loading {MODEL_ID} in 4-bit NF4 on {_device_info} ({_vram_gb} GB)...")
        load_kwargs["quantization_config"] = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_compute_dtype=dtype,
            bnb_4bit_use_double_quant=True,
            llm_int8_skip_modules=["vision_tower", "model.vision_tower", "lm_head"],
        )
    else:
        print(f"[PustakAI] Loading {MODEL_ID} in {dtype} on {_device_info} ({_vram_gb} GB)...")
        load_kwargs["torch_dtype"] = dtype

    _processor = AutoProcessor.from_pretrained(MODEL_ID, trust_remote_code=True, token=HF_TOKEN)

    if AutoModelForImageTextToText is not None:
        try:
            _model = AutoModelForImageTextToText.from_pretrained(MODEL_ID, **load_kwargs).eval()
        except Exception as exc:
            print(f"[PustakAI] Falling back to AutoModelForCausalLM ({exc})")
            _model = AutoModelForCausalLM.from_pretrained(MODEL_ID, **load_kwargs).eval()
    else:
        _model = AutoModelForCausalLM.from_pretrained(MODEL_ID, **load_kwargs).eval()

    _model_ready = True
    print(f"[PustakAI] Model ready: {MODEL_ID}")


# ---------------------------------------------------------------------------
# Helpers: Blur Check, Inference, Defensively Parse JSON
# ---------------------------------------------------------------------------
def estimate_sharpness(image: Image.Image) -> float:
    """Fast Pillow edge-variance sharpness proxy (no OpenCV dependency needed)."""
    gray = image.convert("L").resize((512, 512))
    edges = gray.filter(ImageFilter.FIND_EDGES)
    stat = ImageStat.Stat(edges)
    return float(stat.var[0])


def run_patram_inference(image: Image.Image, prompt: str, max_new_tokens: int = 1200) -> str:
    if not _model_ready:
        load_patram_model()

    img = image.convert("RGB")
    max_side = 960
    if max(img.size) > max_side:
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

    messages = [
        {
            "role": "user",
            "content": [
                {"type": "image"},
                {"type": "text", "text": prompt},
            ],
        }
    ]

    if hasattr(_processor, "apply_chat_template"):
        text = _processor.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True
        )
    else:
        text = f"<image>\n{prompt}"

    inputs = _processor(text=[text], images=[img], return_tensors="pt")
    target_device = _model.device if hasattr(_model, "device") else ("cuda" if torch.cuda.is_available() else "cpu")
    vision_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
    for k, v in inputs.items():
        if hasattr(v, "to"):
            if k in ("patches", "pixel_values") or (hasattr(v, "dtype") and v.dtype == torch.uint8):
                inputs[k] = v.to(device=target_device, dtype=vision_dtype)
            else:
                inputs[k] = v.to(target_device)

    # Diagnostic log once per call so Kaggle output confirms exact tensor dtypes/devices
    print(
        "[PustakAI] Inference inputs:",
        {k: (tuple(v.shape), str(v.dtype), str(v.device)) for k, v in inputs.items() if hasattr(v, "shape")},
        flush=True,
    )

    gen_start = time.time()
    with torch.inference_mode():
        output_ids = _model.generate(
            **inputs,
            max_new_tokens=max_new_tokens,
            do_sample=False,
            use_cache=True,
        )

    input_len = inputs["input_ids"].shape[1]
    new_tokens = output_ids.shape[1] - input_len
    print(f"[PustakAI] Generated {new_tokens} tokens in {time.time() - gen_start:.2f}s", flush=True)
    decoded = _processor.batch_decode(output_ids[:, input_len:], skip_special_tokens=True)[0]
    return decoded.strip()


def extract_json_object(raw_text: str) -> Optional[dict[str, Any]]:
    """Extracts the first balanced JSON object from a model output string."""
    cleaned = raw_text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if fence:
        cleaned = fence.group(1).strip()

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    if start == -1:
        return None
    depth = 0
    in_str = False
    escape = False
    for idx in range(start, len(cleaned)):
        ch = cleaned[idx]
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"':
            in_str = not in_str
            continue
        if in_str:
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                candidate = cleaned[start : idx + 1]
                try:
                    parsed = json.loads(candidate)
                    if isinstance(parsed, dict):
                        return parsed
                except json.JSONDecodeError:
                    return None
    return None


def decode_data_url_image(data_url: str) -> Optional[Image.Image]:
    if not data_url:
        return None
    try:
        payload = data_url.split(",", 1)[1] if "," in data_url else data_url
        raw = base64.b64decode(payload)
        return Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Sarvam AI Helpers (Saaras v4 STT + Bulbul v4 Flash TTS)
# ---------------------------------------------------------------------------
def _resolve_sarvam_key(header_key: Optional[str]) -> str:
    key = (header_key or "").strip() or SARVAM_API_KEY
    if not key:
        raise HTTPException(
            status_code=400,
            detail="Missing Sarvam API key. Set SARVAM_API_KEY in Kaggle Secrets or enter it in PustakAI Settings (X-Sarvam-Key).",
        )
    return key


def _has_devanagari(text: str) -> bool:
    return bool(re.search(r"[\u0900-\u097F]", text))


def _normalize_tts_language(language_code: Optional[str], text: str) -> str:
    lang = (language_code or "").strip()
    if lang in ("hi-IN", "en-IN"):
        return lang
    if _has_devanagari(text):
        return "hi-IN"
    return "en-IN"


BULBUL_V3_SPEAKERS = {
    "aditya", "ritu", "ashutosh", "priya", "neha", "rahul", "pooja", "rohan",
    "simran", "kavya", "amit", "dev", "ishita", "shreya", "ratan", "varun",
    "manan", "sumit", "roopa", "kabir", "aayan", "shubh", "advait", "anand",
    "tanya", "tarun", "sunny", "mani", "gokul", "vijay", "shruti", "suhani",
    "mohit", "kavitha", "rehan", "soham", "rupali",
}
_SPEAKER_ALIASES = {
    "simran_en_customer": "ritu",
    "shubh_enhi_ads": "shubh",
}


def _default_speaker_for_lang(language_code: str) -> str:
    return "shubh" if language_code == "hi-IN" else "ritu"


def _resolve_bulbul_v3_speaker(speaker: Optional[str], language_code: str) -> str:
    raw = (speaker or "").strip().lower()
    if raw in _SPEAKER_ALIASES:
        return _SPEAKER_ALIASES[raw]
    if raw in BULBUL_V3_SPEAKERS:
        return raw
    return _default_speaker_for_lang(language_code)


def _sanitize_quiz(raw_quiz: Any) -> list[dict[str, Any]]:
    """Drop placeholder MCQs if a 7B model echoes template text instead of real content."""
    if not isinstance(raw_quiz, list):
        return []
    placeholder_q = re.compile(r"^(question\s*\d*\??|\.\.\.|your question.*)$", re.IGNORECASE)
    placeholder_opt = re.compile(r"^(option\s*[a-d1-4]|choice\s*[a-d1-4]|\.\.\.)$", re.IGNORECASE)
    cleaned: list[dict[str, Any]] = []
    for item in raw_quiz:
        if not isinstance(item, dict):
            continue
        q_text = str(item.get("question") or "").strip()
        opts = [str(o).strip() for o in (item.get("options") or [])]
        if not q_text or placeholder_q.match(q_text):
            continue
        if len(opts) < 2 or all(placeholder_opt.match(o) for o in opts):
            continue
        try:
            idx = int(item.get("correct_index", 0))
        except (TypeError, ValueError):
            idx = 0
        idx = max(0, min(len(opts) - 1, idx))
        cleaned.append({
            "question": q_text,
            "options": opts[:4],
            "correct_index": idx,
            "explanation": str(item.get("explanation") or "Check the highlighted textbook page for details.").strip(),
        })
    return cleaned


def _safe_tts_truncate(text: str, max_chars: int = SARVAM_TTS_MAX_CHARS) -> str:
    cleaned = re.sub(r"\s+", " ", (text or "")).strip()
    if len(cleaned) <= max_chars:
        return cleaned
    window = cleaned[:max_chars]
    # Prefer cutting cleanly at a sentence boundary
    for sep in (". ", "। ", "! ", "? "):
        pos = window.rfind(sep)
        if pos > max_chars // 2:
            return window[: pos + 1].strip()
    last_space = window.rfind(" ")
    if last_space > max_chars // 2:
        return window[:last_space].strip()
    return window.strip()


async def call_sarvam_stt(
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    language_code: str,
    api_key: str,
) -> dict[str, str]:
    # Strip ";codecs=..." suffix produced by iOS Safari / Chrome MediaRecorder
    base_mime = (content_type or "audio/webm").split(";", 1)[0].strip().lower()
    if base_mime in ("audio/mp4", "audio/m4a", "audio/x-m4a"):
        clean_filename = "question.m4a"
        clean_mime = "audio/mp4"
    elif base_mime in ("audio/ogg", "audio/opus"):
        clean_filename = "question.ogg"
        clean_mime = "audio/ogg"
    elif base_mime in ("audio/wav", "audio/x-wav", "audio/wave"):
        clean_filename = "question.wav"
        clean_mime = "audio/wav"
    else:
        clean_filename = filename or "question.webm"
        if "." not in clean_filename:
            clean_filename = "question.webm"
        clean_mime = "audio/webm"

    print(
        f"[PustakAI] Sarvam STT request: file={clean_filename}, mime={clean_mime} (raw={content_type}), bytes={len(audio_bytes)}, lang={language_code}",
        flush=True,
    )

    headers = {"api-subscription-key": api_key}
    files = {
        "file": (clean_filename, audio_bytes, clean_mime),
    }
    data: dict[str, str] = {
        "model": "saaras:v3",
        "mode": "codemix",
        "language_code": language_code or "unknown",
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(SARVAM_STT_URL, headers=headers, files=files, data=data)

    if resp.status_code != 200:
        print(f"[PustakAI] Sarvam STT error ({resp.status_code}): {resp.text}", flush=True)
        raise HTTPException(
            status_code=502,
            detail=f"Sarvam STT error ({resp.status_code}): {resp.text[:500]}",
        )

    body = resp.json()
    return {
        "transcript": (body.get("transcript") or "").strip(),
        "language_code": body.get("language_code") or language_code or "unknown",
    }


async def call_sarvam_tts(
    text: str,
    language_code: Optional[str],
    speaker: Optional[str],
    pace: float,
    api_key: str,
) -> dict[str, str]:
    safe_text = _safe_tts_truncate(text)
    if not safe_text:
        return {"audio_base64": "", "format": "wav"}

    resolved_lang = _normalize_tts_language(language_code, safe_text)
    resolved_speaker = _resolve_bulbul_v3_speaker(speaker, resolved_lang)
    clamped_pace = max(0.5, min(2.0, float(pace or 1.0)))

    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json",
    }
    payload = {
        "text": safe_text,
        "target_language_code": resolved_lang,
        "model": "bulbul:v3",
        "speaker": resolved_speaker,
        "pace": clamped_pace,
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(SARVAM_TTS_URL, headers=headers, json=payload)

    if resp.status_code != 200:
        print(f"[PustakAI] Sarvam TTS error ({resp.status_code}): {resp.text}", flush=True)
        raise HTTPException(
            status_code=502,
            detail=f"Sarvam TTS error ({resp.status_code}): {resp.text[:500]}",
        )

    body = resp.json()
    audios = body.get("audios") or []
    audio_b64 = audios[0] if audios else ""
    return {
        "audio_base64": audio_b64,
        "format": "wav",
        "speaker": resolved_speaker,
        "language_code": resolved_lang,
    }


# ---------------------------------------------------------------------------
# Prompts tuned for Patram 1.5 + Zero-Hallucination Abstention
# ---------------------------------------------------------------------------
ANALYZE_PROMPT_TEMPLATE = """You are PustakAI powered by BharatGen Patram 1.5.
Carefully inspect this textbook page image (sharpness score: {sharpness:.1f}).

CRITICAL ABSTENTION RULE:
If the textbook page is too blurry, heavily occluded, dark, blank, rotated illegibly, or not a readable educational page, DO NOT guess or hallucinate. Return:
{{
  "abstained": true,
  "abstention_reason": "Short clear explanation of why the page cannot be read reliably."
}}

If the page IS readable, return ONLY valid JSON matching this exact schema (no markdown commentary outside JSON):
{{
  "abstained": false,
  "abstention_reason": null,
  "title": "<short lesson title>",
  "subject": "<subject & grade if visible>",
  "diagram_type": "mermaid",
  "detected_text": "<max 2 key facts from the page, under 180 chars>",
  "steps": [
    {{
      "id": "step-1",
      "label": "<2-3 word title>",
      "narration": "<1 crisp spoken sentence, under 20 words>",
      "highlight_node": "A",
      "card_text": "<under 10 words>",
      "anchor_y": 24
    }},
    {{
      "id": "step-2",
      "label": "<2-3 word title>",
      "narration": "<1 crisp spoken sentence, under 20 words>",
      "highlight_node": "B",
      "card_text": "<under 10 words>",
      "anchor_y": 48
    }},
    {{
      "id": "step-3",
      "label": "<2-3 word title>",
      "narration": "<1 crisp spoken sentence, under 20 words>",
      "highlight_node": "C",
      "card_text": "<under 10 words>",
      "anchor_y": 72
    }}
  ],
  "mermaid_diagram": "flowchart LR\\n  A[<short label>] --> B[<short label>] --> C[<short label>]",
  "formula": {{
    "name": "<real formula name from page, or omit entire formula object as null if no math equation is on page>",
    "expression_latex": "<equation as shown on page, e.g. lhs = rhs>",
    "variables": [
      {{"symbol": "<var1>", "label": "<name>", "unit": "<unit>", "default": 2, "min": 1, "max": 10, "step": 1}},
      {{"symbol": "<var2>", "label": "<name>", "unit": "<unit>", "default": 5, "min": 1, "max": 20, "step": 1}}
    ],
    "output": {{"symbol": "<lhs>", "label": "<result name>", "unit": "<unit>", "expression": "<arithmetic formula using var1, var2 with * / + - ^>", "max_bar": 100}}
  }},
  "quiz": [
    {{
      "question": "<real factual MCQ question strictly from this page>",
      "options": ["<real choice 1>", "<real choice 2>", "<real choice 3>", "<real choice 4>"],
      "correct_index": 0,
      "explanation": "<1 short sentence citing the page fact>"
    }}
  ]
}}
RULES:
- Keep every string concise so JSON finishes quickly.
- Produce EXACTLY 3 objects in "quiz" and 3 objects in "steps", all filled with real content from the image.
- NEVER output placeholder text like "Question 2?", "Question 3?", "Option A", "Option B", "Option C", "Option D", or "...". Every single question and all 4 options must contain real words and numbers from this page.
- FORMULA RULE: If ANY mathematical equation with variables is visible on the page, ALWAYS populate "formula" with its real symbols, units, and arithmetic expression (never leave it null when a formula is printed). Set "formula": null ONLY for pure text/history/geography/chemical-reaction pages with no numerical calculation.
- Use node IDs A, B, C, D in "mermaid_diagram" matching each step's "highlight_node" so the UI animates them in sync.
"""

ASK_TUTOR_PROMPT_TEMPLATE = """You are PustakPrana's interruptible voice tutor powered by BharatGen Patram 1.5.
Answer the student's spoken question using ONLY the attached textbook page image and page context below.

Page Context:
{page_context}

Student Question:
"{question}"

CRITICAL ABSTENTION RULE:
If the question is NOT answerable from this textbook page (off-page trivia, unrelated subject, or illegible section), DO NOT guess or hallucinate. Set "abstained": true and explain clearly why in "abstention_reason".

Return ONLY valid JSON:
{{
  "abstained": false,
  "abstention_reason": null,
  "answer": "Friendly 2-3 sentence spoken answer suitable for text-to-speech.",
  "grounded_quote": "Short phrase or fact read from the page supporting the answer."
}}
"""


async def _run_grounded_qa(image: Image.Image, question: str, page_context: str) -> dict[str, Any]:
    prompt = ASK_TUTOR_PROMPT_TEMPLATE.format(
        page_context=page_context[:2000] or "(No pre-extracted context provided; rely strictly on image.)",
        question=question.strip(),
    )
    async with _gpu_lock:
        raw_output = await asyncio.to_thread(run_patram_inference, image, prompt, 240)

    parsed = extract_json_object(raw_output)
    if parsed is None:
        lower = raw_output.lower()
        abstained = any(
            kw in lower
            for kw in ("not on this page", "not mentioned", "cannot answer", "unclear", "abstain", "off-page")
        )
        return {
            "abstained": abstained,
            "abstention_reason": raw_output[:220] if abstained else None,
            "answer": "" if abstained else raw_output[:600],
            "grounded_quote": None,
        }

    parsed.setdefault("abstained", False)
    parsed.setdefault("abstention_reason", None)
    parsed.setdefault("answer", "")
    parsed.setdefault("grounded_quote", None)
    return parsed


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "ready": _model_ready,
        "model_id": MODEL_ID,
        "device": _device_info,
        "vram_gb": _vram_gb,
        "quantized_4bit": _should_use_4bit() if torch.cuda.is_available() else False,
        "sarvam_configured": bool(SARVAM_API_KEY),
    }


@app.post("/analyze-page")
async def analyze_page(
    file: UploadFile = File(...),
    hint: str = Form(default=""),
):
    started = time.time()
    raw_bytes = await file.read()
    image = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    sharpness = estimate_sharpness(image)

    prompt = ANALYZE_PROMPT_TEMPLATE.format(sharpness=sharpness)
    if hint:
        prompt += f"\nOptional user hint: {hint}\n"

    async with _gpu_lock:
        raw_output = await asyncio.to_thread(run_patram_inference, image, prompt, 900)

    parsed = extract_json_object(raw_output)
    elapsed_ms = int((time.time() - started) * 1000)

    if parsed is None:
        lower = raw_output.lower()
        abstained = any(
            kw in lower
            for kw in ("cannot read", "unclear", "blurry", "illegible", "abstain", "not readable", "insufficient")
        )
        if abstained:
            return {
                "abstained": True,
                "abstention_reason": raw_output[:240],
                "model_id": MODEL_ID,
                "inference_ms": elapsed_ms,
                "sharpness": round(sharpness, 1),
            }

        return {
            "abstained": False,
            "abstention_reason": None,
            "title": "Scanned Textbook Page",
            "subject": "NCERT / Indian Curriculum",
            "diagram_type": "mermaid",
            "detected_text": raw_output[:1200],
            "steps": [
                {
                    "id": "step-1",
                    "label": "Page Overview",
                    "narration": raw_output[:280],
                    "highlight_node": "A",
                    "card_text": raw_output[:160],
                    "anchor_y": 30,
                },
                {
                    "id": "step-2",
                    "label": "Key Takeaway",
                    "narration": "Tap Interrupt and Ask anytime to ask a question about any line or formula on this page.",
                    "highlight_node": "B",
                    "card_text": "Grounded on scanned page",
                    "anchor_y": 62,
                },
            ],
            "mermaid_diagram": "flowchart LR\n  A[Scanned Page] --> B[Key Concept] --> C[Ask Tutor]",
            "formula": None,
            "quiz": [],
            "model_id": MODEL_ID,
            "inference_ms": elapsed_ms,
            "sharpness": round(sharpness, 1),
        }

    parsed.setdefault("abstained", False)
    parsed.setdefault("abstention_reason", None)
    parsed["model_id"] = MODEL_ID
    parsed["inference_ms"] = elapsed_ms
    parsed["sharpness"] = round(sharpness, 1)
    if not parsed.get("abstained"):
        parsed.setdefault("diagram_type", "mermaid")
        parsed.setdefault("steps", [])
        parsed["quiz"] = _sanitize_quiz(parsed.get("quiz", []))
        parsed.setdefault("formula", None)
    return parsed


@app.post("/ask-tutor")
async def ask_tutor(
    question: str = Form(default=""),
    page_context: str = Form(default=""),
    file: Optional[UploadFile] = File(default=None),
    payload: Optional[str] = Form(default=None),
):
    started = time.time()
    image: Optional[Image.Image] = None

    if file is not None:
        raw_bytes = await file.read()
        image = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    elif payload:
        try:
            data = json.loads(payload)
            question = question or data.get("question", "")
            page_context = page_context or data.get("page_context", "")
            image = decode_data_url_image(data.get("image_base64", ""))
        except json.JSONDecodeError:
            pass

    if not question.strip():
        return {
            "abstained": True,
            "abstention_reason": "No question was received. Please try speaking or typing again.",
            "answer": "",
            "grounded_quote": None,
            "model_id": MODEL_ID,
        }

    if image is None:
        image = Image.new("RGB", (256, 256), color=(255, 255, 255))

    result = await _run_grounded_qa(image, question, page_context)
    result["model_id"] = MODEL_ID
    result["inference_ms"] = int((time.time() - started) * 1000)
    return result


# ---------------------------------------------------------------------------
# Sarvam AI Voice Endpoints
# ---------------------------------------------------------------------------
class VoiceTTSRequest(BaseModel):
    text: str
    language_code: str = "en-IN"
    speaker: Optional[str] = None
    pace: float = 1.0


@app.post("/voice/stt")
async def voice_stt(
    file: UploadFile = File(...),
    language_code: str = Form(default="unknown"),
    x_sarvam_key: Optional[str] = Header(default=None, alias="X-Sarvam-Key"),
):
    api_key = _resolve_sarvam_key(x_sarvam_key)
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio upload.")

    return await call_sarvam_stt(
        audio_bytes=audio_bytes,
        filename=file.filename or "question.webm",
        content_type=file.content_type or "audio/webm",
        language_code=language_code,
        api_key=api_key,
    )


@app.post("/voice/tts")
async def voice_tts(
    body: VoiceTTSRequest,
    x_sarvam_key: Optional[str] = Header(default=None, alias="X-Sarvam-Key"),
):
    api_key = _resolve_sarvam_key(x_sarvam_key)
    return await call_sarvam_tts(
        text=body.text,
        language_code=body.language_code,
        speaker=body.speaker,
        pace=body.pace,
        api_key=api_key,
    )


@app.post("/voice/ask-live")
async def voice_ask_live(
    audio: UploadFile = File(...),
    image: Optional[UploadFile] = File(default=None),
    page_context: str = Form(default=""),
    language_code: str = Form(default="unknown"),
    x_sarvam_key: Optional[str] = Header(default=None, alias="X-Sarvam-Key"),
):
    started = time.time()
    api_key = _resolve_sarvam_key(x_sarvam_key)

    audio_bytes = await audio.read()
    if not audio_bytes:
        return {
            "transcript": "",
            "language_code": language_code,
            "answer": "",
            "abstained": True,
            "abstention_reason": "No audio was captured. Please hold or speak clearly and try again.",
            "grounded_quote": None,
            "audio_base64": "",
            "format": "wav",
            "model_id": MODEL_ID,
            "inference_ms": int((time.time() - started) * 1000),
        }

    # 1. Transcribe student's question with Sarvam Saaras v4 (codemix for Hinglish!)
    stt_res = await call_sarvam_stt(
        audio_bytes=audio_bytes,
        filename=audio.filename or "question.webm",
        content_type=audio.content_type or "audio/webm",
        language_code=language_code,
        api_key=api_key,
    )
    transcript = stt_res["transcript"]
    detected_lang = stt_res["language_code"]

    if not transcript:
        return {
            "transcript": "",
            "language_code": detected_lang,
            "answer": "",
            "abstained": True,
            "abstention_reason": "Could not hear a clear question. Please speak closer to the mic or try again.",
            "grounded_quote": None,
            "audio_base64": "",
            "format": "wav",
            "model_id": MODEL_ID,
            "inference_ms": int((time.time() - started) * 1000),
        }

    # 2. Grounded Q&A on textbook page using BharatGen Patram 1.5
    if image is not None:
        img_bytes = await image.read()
        pil_image = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    else:
        pil_image = Image.new("RGB", (256, 256), color=(255, 255, 255))

    qa = await _run_grounded_qa(pil_image, transcript, page_context)
    abstained = bool(qa.get("abstained"))
    answer_text = qa.get("answer") or ""
    spoken_text = (
        "This question is not covered on your textbook page. Please ask something visible on the page."
        if abstained
        else answer_text
    )

    # 3. Synthesize spoken reply via Sarvam Bulbul v4 Flash
    tts_lang = _normalize_tts_language(
        language_code if language_code in ("hi-IN", "en-IN") else detected_lang,
        spoken_text,
    )
    tts_res = await call_sarvam_tts(
        text=spoken_text,
        language_code=tts_lang,
        speaker=None,
        pace=1.0,
        api_key=api_key,
    )

    return {
        "transcript": transcript,
        "language_code": detected_lang,
        "answer": answer_text,
        "abstained": abstained,
        "abstention_reason": qa.get("abstention_reason"),
        "grounded_quote": qa.get("grounded_quote"),
        "audio_base64": tts_res["audio_base64"],
        "format": tts_res["format"],
        "speaker": tts_res["speaker"],
        "model_id": MODEL_ID,
        "inference_ms": int((time.time() - started) * 1000),
    }


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    load_patram_model()

    if ENABLE_NGROK:
        from pyngrok import ngrok, conf

        if NGROK_AUTHTOKEN:
            try:
                ngrok.set_auth_token(NGROK_AUTHTOKEN)
            except Exception:
                conf.get_default().auth_token = NGROK_AUTHTOKEN
        public_url = ngrok.connect(PORT, "http").public_url
        print("=" * 64)
        print("  PustakAI Patram 1.5 + Sarvam Voice Server is LIVE!")
        print(f"  Copy this URL into PustakAI Settings modal: {public_url}")
        print(f"  Health check: {public_url}/health")
        print(f"  Sarvam AI pre-configured: {bool(SARVAM_API_KEY)}")
        print("=" * 64)

    uvicorn.run(app, host="0.0.0.0", port=PORT)
