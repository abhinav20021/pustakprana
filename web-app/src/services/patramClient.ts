import {
  AppSettings,
  AskTutorResponse,
  HealthStatus,
  PageLesson,
  VoiceAskLiveResponse,
  VoiceEngine,
  VoiceLangPref,
} from '../types/pustak';
import { SAMPLE_PAGES, dataUrlToFile } from '../data/samplePages';

const STORAGE_URL_KEY = 'pustakprana_patram_api_url';
const STORAGE_LANG_KEY = 'pustakprana_voice_lang';
const STORAGE_ENGINE_KEY = 'pustakprana_voice_engine';
const STORAGE_SARVAM_KEY = 'pustakprana_sarvam_api_key';

// Legacy PustakAI keys migrated automatically on read so nothing is lost
const LEGACY_URL_KEY = 'pustakai_patram_api_url';
const LEGACY_LANG_KEY = 'pustakai_voice_lang';
const LEGACY_ENGINE_KEY = 'pustakai_voice_engine';
const LEGACY_SARVAM_KEY = 'pustakai_sarvam_api_key';

function readWithMigration(newKey: string, legacyKey: string): string | null {
  const current = localStorage.getItem(newKey);
  if (current !== null) return current;
  const legacy = localStorage.getItem(legacyKey);
  if (legacy !== null) {
    try {
      localStorage.setItem(newKey, legacy);
      localStorage.removeItem(legacyKey);
    } catch {
      // ignore storage errors
    }
    return legacy;
  }
  return null;
}

export function getEnvApiUrl(): string {
  const raw = (import.meta.env.PATRAM_API_URL || import.meta.env.VITE_PATRAM_API_URL || '') as string;
  return normalizeUrl(raw);
}

export function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function loadSettings(): AppSettings {
  const savedUrl = readWithMigration(STORAGE_URL_KEY, LEGACY_URL_KEY);
  const savedLang = readWithMigration(STORAGE_LANG_KEY, LEGACY_LANG_KEY) as VoiceLangPref | null;
  const savedEngine = readWithMigration(STORAGE_ENGINE_KEY, LEGACY_ENGINE_KEY) as VoiceEngine | null;
  const savedSarvamKey = readWithMigration(STORAGE_SARVAM_KEY, LEGACY_SARVAM_KEY) || '';
  return {
    apiUrl: savedUrl !== null ? normalizeUrl(savedUrl) : getEnvApiUrl(),
    voiceLang: savedLang === 'en-IN' || savedLang === 'hi-IN' || savedLang === 'auto' ? savedLang : 'auto',
    voiceEngine: savedEngine === 'browser' || savedEngine === 'sarvam' ? savedEngine : 'sarvam',
    sarvamApiKey: savedSarvamKey.trim(),
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_URL_KEY, normalizeUrl(settings.apiUrl));
  localStorage.setItem(STORAGE_LANG_KEY, settings.voiceLang);
  localStorage.setItem(STORAGE_ENGINE_KEY, settings.voiceEngine);
  localStorage.setItem(STORAGE_SARVAM_KEY, settings.sarvamApiKey.trim());
}

export function saveVoiceLang(voiceLang: VoiceLangPref): void {
  localStorage.setItem(STORAGE_LANG_KEY, voiceLang);
}

function commonHeaders(sarvamApiKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'ngrok-skip-browser-warning': 'true',
  };
  const key = (sarvamApiKey || '').trim();
  if (key) {
    headers['X-Sarvam-Key'] = key;
  }
  return headers;
}

export async function checkServerHealth(url: string): Promise<HealthStatus> {
  const cleanUrl = normalizeUrl(url);
  if (!cleanUrl) {
    return { online: false, url: '', error: 'No PATRAM_API_URL configured (using Demo Mode)' };
  }

  const start = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${cleanUrl}/health`, {
      method: 'GET',
      headers: commonHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      online: true,
      url: cleanUrl,
      model_id: data.model_id || 'bharatgenai/Patram1.5-7B',
      device: data.device || 'GPU',
      vram_gb: data.vram_gb,
      sarvam_configured: Boolean(data.sarvam_configured),
      latency_ms: Math.round(performance.now() - start),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Connection failed';
    return {
      online: false,
      url: cleanUrl,
      error: message.includes('abort') ? 'Timed out after 5s' : message,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

async function compressImageForUpload(
  file: File | undefined,
  imageDataUrl: string,
  maxSide = 960,
  quality = 0.82
): Promise<File> {
  // Fast path: rasterize & compress down to ~960px JPEG to speed up mobile uploads + Patram prefill
  const srcUrl = file ? URL.createObjectURL(file) : imageDataUrl;
  const shouldRevoke = Boolean(file);
  try {
    return await new Promise<File>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width || 960;
        const h = img.naturalHeight || img.height || 960;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('JPEG encode failed'));
              return;
            }
            resolve(new File([blob], 'textbook-page.jpg', { type: 'image/jpeg' }));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = srcUrl;
    });
  } catch {
    return file || (await dataUrlToFile(imageDataUrl, 'textbook-page.png'));
  } finally {
    if (shouldRevoke) URL.revokeObjectURL(srcUrl);
  }
}

export async function analyzeTextbookPage(params: {
  imageDataUrl: string;
  file?: File;
  sampleId?: 'physics' | 'biology' | 'blurry';
  apiUrl: string;
  serverOnline: boolean;
}): Promise<PageLesson> {
  const { imageDataUrl, file, sampleId, apiUrl, serverOnline } = params;
  const cleanUrl = normalizeUrl(apiUrl);

  if (cleanUrl && serverOnline && sampleId !== 'blurry') {
    const uploadFile = await compressImageForUpload(file, imageDataUrl, 960, 0.82);
    const form = new FormData();
    form.append('file', uploadFile);
    if (sampleId) {
      form.append('hint', `Sample NCERT page: ${sampleId}`);
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 120000);
    try {
      const res = await fetch(`${cleanUrl}/analyze-page`, {
        method: 'POST',
        headers: commonHeaders(),
        body: form,
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const data: PageLesson = await res.json();
      return { ...data, is_demo: false };
    } finally {
      window.clearTimeout(timer);
    }
  }

  await new Promise((r) => window.setTimeout(r, 950));

  if (sampleId) {
    const found = SAMPLE_PAGES.find((p) => p.id === sampleId);
    if (found) return found.lesson;
  }

  return {
    abstained: true,
    abstention_reason:
      'No live Patram 1.5 GPU server is connected yet, so PustakPrana will not guess the contents of your custom photo. Open Settings to paste your Kaggle ngrok URL, or tap "Try Sample NCERT Page" to run the interactive demo.',
    model_id: 'Demo Mode (Offline Guardrail)',
    is_demo: true,
  };
}

function demoAnswerQuestion(question: string, lesson: PageLesson): AskTutorResponse {
  const q = question.toLowerCase();
  const title = (lesson.title || '').toLowerCase();

  const offPageKeywords = [
    'cricket',
    'world cup',
    'ipl',
    'modi',
    'weather',
    'capital of',
    'movie',
    'song',
    'bollywood',
    'stock',
    'bitcoin',
    'recipe',
    'python code',
    'javascript',
    'who won',
    'president',
  ];
  if (offPageKeywords.some((k) => q.includes(k))) {
    return {
      abstained: true,
      abstention_reason: `This question ("${question}") is not covered on the scanned textbook page. Patram 1.5 only answers using grounded page evidence.`,
      answer: '',
      grounded_quote: null,
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      is_demo: true,
      voice_source: 'browser',
    };
  }

  const wantsHinglish = q.includes('hinglish') || q.includes('hindi') || q.includes('समझ');

  if (title.includes('ohm')) {
    if (wantsHinglish) {
      return {
        abstained: false,
        abstention_reason: null,
        answer:
          'Bilkul simple hai! Ohm’s Law kehta hai ki constant temperature par voltage V barabar hota hai current I guna resistance R ke. Agar aap resistor R badhaoge aur battery V same rakhoge, toh current I kam ho jaayega.',
        grounded_quote: 'V = I × R (At constant temperature)',
        model_id: 'bharatgenai/Patram1.5-7B (Demo)',
        is_demo: true,
        voice_source: 'browser',
      };
    }
    if (q.includes('double') || q.includes('half') || q.includes('increase') || q.includes('resistance')) {
      return {
        abstained: false,
        abstention_reason: null,
        answer:
          'According to the note at the bottom of the page, if you double the resistance R while keeping voltage V constant, the electric current I is cut in half. Try dragging the R slider in the formula card to see it live!',
        grounded_quote: 'Doubling R at constant V cuts current I in half.',
        model_id: 'bharatgenai/Patram1.5-7B (Demo)',
        is_demo: true,
        voice_source: 'browser',
      };
    }
    if (q.includes('unit') || q.includes('ammeter') || q.includes('voltmeter')) {
      return {
        abstained: false,
        abstention_reason: null,
        answer:
          'Voltage is measured in Volts using a voltmeter connected in parallel across the resistor. Current is measured in Amperes using an ammeter in series, and resistance is measured in Ohms.',
        grounded_quote: 'SI Units: Volt (V), Ampere (A), Ohm (Ω).',
        model_id: 'bharatgenai/Patram1.5-7B (Demo)',
        is_demo: true,
        voice_source: 'browser',
      };
    }
    return {
      abstained: false,
      abstention_reason: null,
      answer:
        'From this page, Ohm’s Law says V equals I times R at constant temperature. The battery pushes current through the resistor, and higher resistance reduces the current flowing through the ammeter.',
      grounded_quote: 'V = I × R • Fig. 11.2 Simple Electric Circuit',
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      is_demo: true,
      voice_source: 'browser',
    };
  }

  if (title.includes('circulation') || title.includes('heart')) {
    if (wantsHinglish) {
      return {
        abstained: false,
        abstention_reason: null,
        answer:
          'Asaan bhasha mein samjho: humare dil mein chaar chambers hain taaki oxygen-rich aur CO₂-rich blood mix na ho. Ek cycle mein khoon dil se do baar guzarta hai — pehle lungs tak jaata hai, phir poori body mein pump hota hai!',
        grounded_quote: 'Blood passes through the heart twice in each complete cycle.',
        model_id: 'bharatgenai/Patram1.5-7B (Demo)',
        is_demo: true,
        voice_source: 'browser',
      };
    }
    if (q.includes('thick') || q.includes('ventricle') || q.includes('atria') || q.includes('wall')) {
      return {
        abstained: false,
        abstention_reason: null,
        answer:
          'The ventricles have thicker muscular walls than the atria because they have to pump blood forcefully out of the heart — to the lungs on the right side and to the entire body on the left side.',
        grounded_quote: 'Ventricles have thicker muscular walls than atria.',
        model_id: 'bharatgenai/Patram1.5-7B (Demo)',
        is_demo: true,
        voice_source: 'browser',
      };
    }
    return {
      abstained: false,
      abstention_reason: null,
      answer:
        'This page shows double circulation: blood flows through the heart twice per cycle — once to the lungs to pick up oxygen, and once to body organs. At rest, cardiac output is about 5.04 litres per minute.',
      grounded_quote: 'CO = HR × SV (72 bpm × 70 mL ≈ 5.04 L/min)',
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      is_demo: true,
      voice_source: 'browser',
    };
  }

  return {
    abstained: true,
    abstention_reason:
      'Patram 1.5 could not verify this answer against a clear textbook page. Please scan a clearer page or connect the Kaggle GPU server.',
    answer: '',
    grounded_quote: null,
    model_id: 'Demo Mode',
    is_demo: true,
    voice_source: 'browser',
  };
}

export async function askPageTutor(params: {
  question: string;
  lesson: PageLesson;
  imageDataUrl: string;
  apiUrl: string;
  serverOnline: boolean;
}): Promise<AskTutorResponse> {
  const { question, lesson, imageDataUrl, apiUrl, serverOnline } = params;
  const cleanUrl = normalizeUrl(apiUrl);

  if (cleanUrl && serverOnline && !lesson.is_demo) {
    const file = await compressImageForUpload(undefined, imageDataUrl, 960, 0.8);
    const form = new FormData();
    form.append('question', question);
    form.append('page_context', lesson.detected_text || lesson.title || '');
    form.append('file', file);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 90000);
    try {
      const res = await fetch(`${cleanUrl}/ask-tutor`, {
        method: 'POST',
        headers: commonHeaders(),
        body: form,
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: AskTutorResponse = await res.json();
      return { ...data, is_demo: false };
    } finally {
      window.clearTimeout(timer);
    }
  }

  await new Promise((r) => window.setTimeout(r, 650));
  return demoAnswerQuestion(question, lesson);
}

// ---------------------------------------------------------------------------
// Sarvam AI Voice API Wrappers (via Kaggle FastAPI proxy)
// ---------------------------------------------------------------------------
export async function sarvamStt(params: {
  audioBlob: Blob;
  languageCode: VoiceLangPref;
  apiUrl: string;
  sarvamApiKey?: string;
}): Promise<{ transcript: string; language_code: string }> {
  const cleanUrl = normalizeUrl(params.apiUrl);
  const ext = params.audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
  const form = new FormData();
  form.append('file', new File([params.audioBlob], `question.${ext}`, { type: params.audioBlob.type || 'audio/webm' }));
  form.append('language_code', params.languageCode === 'auto' ? 'unknown' : params.languageCode);

  const res = await fetch(`${cleanUrl}/voice/stt`, {
    method: 'POST',
    headers: commonHeaders(params.sarvamApiKey),
    body: form,
  });
  if (!res.ok) {
    throw new Error(`Sarvam STT failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function sarvamTts(params: {
  text: string;
  languageCode: 'en-IN' | 'hi-IN';
  apiUrl: string;
  sarvamApiKey?: string;
  pace?: number;
}): Promise<{ audio_base64: string; format: string; speaker?: string }> {
  const cleanUrl = normalizeUrl(params.apiUrl);
  const speaker = params.languageCode === 'hi-IN' ? 'shubh' : 'ritu';

  const res = await fetch(`${cleanUrl}/voice/tts`, {
    method: 'POST',
    headers: {
      ...commonHeaders(params.sarvamApiKey),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: params.text,
      language_code: params.languageCode,
      speaker,
      pace: params.pace ?? 1.0,
    }),
  });
  if (!res.ok) {
    throw new Error(`Sarvam TTS failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function askLiveWithSarvam(params: {
  audioBlob: Blob;
  lesson: PageLesson;
  imageDataUrl: string;
  languageCode: VoiceLangPref;
  apiUrl: string;
  sarvamApiKey?: string;
}): Promise<VoiceAskLiveResponse> {
  const cleanUrl = normalizeUrl(params.apiUrl);
  const rawMime = (params.audioBlob.type || 'audio/webm').split(';')[0].trim().toLowerCase();
  const ext = rawMime.includes('mp4') || rawMime.includes('m4a') ? 'm4a' : rawMime.includes('ogg') ? 'ogg' : 'webm';
  const cleanMime = ext === 'm4a' ? 'audio/mp4' : ext === 'ogg' ? 'audio/ogg' : 'audio/webm';
  const imageFile = await compressImageForUpload(undefined, params.imageDataUrl, 960, 0.8);

  const form = new FormData();
  form.append('audio', new File([params.audioBlob], `question.${ext}`, { type: cleanMime }));
  form.append('image', imageFile);
  form.append('page_context', params.lesson.detected_text || params.lesson.title || '');
  form.append('language_code', params.languageCode === 'auto' ? 'unknown' : params.languageCode);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 110000);
  try {
    const res = await fetch(`${cleanUrl}/voice/ask-live`, {
      method: 'POST',
      headers: commonHeaders(params.sarvamApiKey),
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.detail) detail = String(errJson.detail);
      } catch {
        // ignore non-json error body
      }
      throw new Error(`Live voice pipeline failed (${detail})`);
    }
    const data: VoiceAskLiveResponse = await res.json();
    return { ...data, is_demo: false, voice_source: 'sarvam' };
  } finally {
    window.clearTimeout(timer);
  }
}
