import { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Server,
  Volume2,
  Mic,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AppSettings, HealthStatus, VoiceEngine, VoiceLangPref } from '../types/pustak';
import { checkServerHealth, getEnvApiUrl, normalizeUrl } from '../services/patramClient';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  health: HealthStatus;
  onClose: () => void;
  onSave: (settings: AppSettings, health: HealthStatus) => void;
}

export function SettingsModal({ open, settings, health, onClose, onSave }: SettingsModalProps) {
  const [url, setUrl] = useState(settings.apiUrl);
  const [voiceLang, setVoiceLang] = useState<VoiceLangPref>(settings.voiceLang);
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>(settings.voiceEngine);
  const [sarvamApiKey, setSarvamApiKey] = useState(settings.sarvamApiKey);
  const [showSarvamKey, setShowSarvamKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<HealthStatus>(health);

  useEffect(() => {
    if (open) {
      setUrl(settings.apiUrl);
      setVoiceLang(settings.voiceLang);
      setVoiceEngine(settings.voiceEngine);
      setSarvamApiKey(settings.sarvamApiKey);
      setTestResult(health);
    }
  }, [open, settings, health]);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    const res = await checkServerHealth(url);
    setTestResult(res);
    setTesting(false);
  };

  const handleSave = async () => {
    const cleanUrl = normalizeUrl(url);
    setTesting(true);
    const nextHealth = cleanUrl ? await checkServerHealth(cleanUrl) : { online: false, url: '' };
    setTesting(false);
    onSave(
      {
        apiUrl: cleanUrl,
        voiceLang,
        voiceEngine,
        sarvamApiKey: sarvamApiKey.trim(),
      },
      nextHealth
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-700/80 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Settings</h2>
              <p className="text-xs text-slate-400">Patram 1.5 Endpoint & Sarvam Voice</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Kaggle URL */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5">
              PATRAM_API_URL (ngrok HTTPS URL)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxx-xx-xx.ngrok-free.app"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
              >
                {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Test /health
              </button>
              <button
                type="button"
                onClick={() => setUrl(getEnvApiUrl())}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white"
              >
                Use .env default
              </button>
              {url && (
                <button
                  type="button"
                  onClick={() => {
                    setUrl('');
                    setTestResult({ online: false, url: '' });
                  }}
                  className="ml-auto rounded-lg px-2 py-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
                >
                  Clear (Demo)
                </button>
              )}
            </div>
          </div>

          {/* Connection status */}
          <div
            className={`rounded-2xl border p-3 text-xs ${
              testResult.online
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
            }`}
          >
            <div className="flex items-start gap-2">
              {testResult.online ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {testResult.online ? 'Connected to Live Patram 1.5 GPU' : 'Demo Mode Active (Offline Fallback)'}
                </div>
                {testResult.online ? (
                  <div className="text-[11px] text-emerald-200/85">
                    {testResult.model_id} • {testResult.device}
                    {testResult.vram_gb ? ` (${testResult.vram_gb} GB)` : ''} • {testResult.latency_ms}ms
                    {testResult.sarvam_configured ? ' • Sarvam secret ready' : ''}
                  </div>
                ) : (
                  <div className="text-[11px] text-amber-200/80">
                    {testResult.error || 'Leave blank to demo pre-loaded NCERT pages instantly.'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Voice Engine Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5">
              <Mic className="h-3.5 w-3.5 text-amber-400" />
              Live Voice Engine
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVoiceEngine('sarvam')}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  voiceEngine === 'sarvam'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold">Sarvam AI</div>
                <div className="text-[10px] opacity-80">Bulbul v4 + Saaras v4</div>
              </button>
              <button
                type="button"
                onClick={() => setVoiceEngine('browser')}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  voiceEngine === 'browser'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold">Browser Fallback</div>
                <div className="text-[10px] opacity-80">Web Speech API</div>
              </button>
            </div>
          </div>

          {/* Optional Sarvam API Key */}
          {voiceEngine === 'sarvam' && (
            <div>
              <label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                  Sarvam API Key <span className="text-[10px] font-normal text-slate-400">(optional)</span>
                </span>
                {testResult.sarvam_configured && (
                  <span className="text-[10px] font-semibold text-emerald-300">Server key active</span>
                )}
              </label>
              <div className="relative">
                <input
                  type={showSarvamKey ? 'text' : 'password'}
                  value={sarvamApiKey}
                  onChange={(e) => setSarvamApiKey(e.target.value)}
                  placeholder="sk_... (sent via X-Sarvam-Key if needed)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-3.5 pr-10 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSarvamKey((s) => !s)}
                  aria-label={showSarvamKey ? 'Hide key' : 'Show key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showSarvamKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[10px] text-slate-400 leading-relaxed">
                Saved in <span className="font-mono text-slate-300">localStorage</span>. If your Kaggle notebook already has{' '}
                <span className="font-mono text-slate-300">SARVAM_API_KEY</span> set, leave this blank. Automatically falls back to Browser Web Speech when offline.
              </p>
            </div>
          )}

          {/* Voice Tutor Language */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5">
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              Voice Tutor Language
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Auto-Detect' },
                  { id: 'en-IN', label: 'English (IN)' },
                  { id: 'hi-IN', label: 'Hinglish / HI' },
                ] as { id: VoiceLangPref; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVoiceLang(opt.id)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    voiceLang === opt.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={testing}
            className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
