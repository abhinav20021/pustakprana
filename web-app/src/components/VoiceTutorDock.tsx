import { useState } from 'react';
import { Mic, MicOff, Send, Loader2, Play, X, Sparkles, Volume2, VolumeX, Globe2, SlidersHorizontal } from 'lucide-react';
import { AskTutorResponse, VoiceLangPref, VoiceStage } from '../types/pustak';
import { AbstentionCard } from './AbstentionCard';
import { TrustSeal } from './TrustSeal';

interface VoiceTutorDockProps {
  isSpeaking: boolean;
  isListening: boolean;
  isMuted: boolean;
  voiceStage: VoiceStage;
  voiceLabel: string;
  activeTtsSource: 'sarvam' | 'browser';
  sarvamAvailable: boolean;
  voiceLang: VoiceLangPref;
  sliderSummary?: string | null;
  pageSharpness?: number;
  transcript: string;
  speechError: string | null;
  thinking: boolean;
  lastQuestion: string;
  tutorReply: AskTutorResponse | null;
  onChangeVoiceLang: (lang: VoiceLangPref) => void;
  onInterruptAndAsk: () => void;
  onStopListening: () => void;
  onSubmitQuestion: (question: string) => void;
  onResumeLesson: () => void;
  onToggleMute: () => void;
  onDismissReply: () => void;
}

const QUICK_CHIPS = [
  'Explain in Hinglish',
  'What if resistance doubles?',
  'Who won the 2011 World Cup?',
];

const LANG_OPTIONS: { id: VoiceLangPref; label: string }[] = [
  { id: 'auto', label: 'Auto-Detect' },
  { id: 'en-IN', label: 'English (India)' },
  { id: 'hi-IN', label: 'Hinglish / Hindi' },
];

function WaveformBars({ dark = false }: { dark?: boolean }) {
  const color = dark ? 'bg-slate-950' : 'bg-emerald-300';
  return (
    <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
      <span className={`w-0.5 h-3 ${color} rounded-full animate-wave-1`} />
      <span className={`w-0.5 h-3.5 ${color} rounded-full animate-wave-2`} />
      <span className={`w-0.5 h-2.5 ${color} rounded-full animate-wave-3`} />
      <span className={`w-0.5 h-3 ${color} rounded-full animate-wave-1`} />
    </span>
  );
}

export function VoiceTutorDock({
  isSpeaking,
  isListening,
  isMuted,
  voiceStage,
  voiceLabel,
  activeTtsSource,
  sarvamAvailable,
  voiceLang,
  sliderSummary,
  pageSharpness,
  transcript,
  speechError,
  thinking,
  lastQuestion,
  tutorReply,
  onChangeVoiceLang,
  onInterruptAndAsk,
  onStopListening,
  onSubmitQuestion,
  onResumeLesson,
  onToggleMute,
  onDismissReply,
}: VoiceTutorDockProps) {
  const [typedOpen, setTypedOpen] = useState(false);
  const [typedText, setTypedText] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const q = typedText.trim();
    if (!q) return;
    setTypedText('');
    setTypedOpen(false);
    onSubmitQuestion(q);
  };

  const showTranscribing = voiceStage === 'transcribing';
  const showReadingPage = voiceStage === 'thinking' || (thinking && !showTranscribing);
  const showSpeakingPill = isSpeaking && voiceStage === 'speaking' && !isListening && !thinking;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center pointer-events-none px-3 pb-safe">
      <div className="w-full max-w-lg pointer-events-auto space-y-2">
        {/* Live Voice Pipeline Status Cards */}
        {(isListening || showTranscribing || showReadingPage || showSpeakingPill || speechError || tutorReply) && (
          <div className="space-y-2">
            {isListening && (
              <div className="ar-glass rounded-2xl p-3.5 text-white shadow-2xl border-rose-400/50">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                    Listening... {sarvamAvailable ? '(Sarvam Mic)' : '(Browser Mic)'}
                  </div>
                  <button
                    type="button"
                    onClick={onStopListening}
                    className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-400"
                  >
                    Done
                  </button>
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-100">
                  {transcript ||
                    (sarvamAvailable
                      ? 'Speak naturally in English or Hinglish, then tap Done to send to Saaras v3.'
                      : 'e.g., "Explain in Hinglish" or "What happens if R doubles?"')}
                </p>
              </div>
            )}

            {showTranscribing && (
              <div className="ar-glass rounded-2xl p-3.5 text-white shadow-2xl border-sky-400/45">
                <div className="flex items-center gap-2.5 text-xs font-bold text-sky-200">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
                  <span>Transcribing (Saaras v3)...</span>
                </div>
              </div>
            )}

            {showReadingPage && (
              <div className="ar-glass rounded-2xl p-3.5 text-white shadow-2xl border-amber-400/45">
                <div className="flex items-center gap-2.5 text-xs font-bold text-amber-200">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  <span>
                    Reading Page (Patram 1.5)...
                    {lastQuestion ? ` “${lastQuestion}”` : ''}
                  </span>
                </div>
              </div>
            )}

            {showSpeakingPill && !tutorReply && (
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-slate-950/85 px-3.5 py-1.5 text-[11px] font-bold text-emerald-200 backdrop-blur-md shadow-lg">
                  <WaveformBars />
                  <span>
                    {activeTtsSource === 'sarvam' ? 'Speaking (Bulbul v3)...' : `Speaking (${voiceLabel})...`}
                  </span>
                </div>
              </div>
            )}

            {speechError && !isListening && (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-950/90 px-3.5 py-2.5 text-xs text-amber-100 backdrop-blur-md flex items-center justify-between gap-2">
                <span>{speechError}</span>
                <button
                  type="button"
                  onClick={() => setTypedOpen(true)}
                  className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
                >
                  Type
                </button>
              </div>
            )}

            {tutorReply && !thinking && !isListening && !showTranscribing && (
              tutorReply.abstained ? (
                <AbstentionCard
                  compact
                  title="Off-Page / Unclear Question"
                  reason={tutorReply.abstention_reason}
                  onDismiss={onResumeLesson}
                />
              ) : (
                <div className="ar-glass rounded-2xl p-3.5 text-white shadow-2xl border-emerald-400/45">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {tutorReply.voice_source === 'sarvam'
                          ? 'Sarvam • Bulbul v3 Answer'
                          : 'Patram Tutor Answer'}
                      </span>
                      {isSpeaking && <WaveformBars />}
                    </div>
                    <button
                      type="button"
                      onClick={onDismissReply}
                      aria-label="Close answer"
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {lastQuestion && (
                    <p className="text-[11px] text-slate-300 italic mb-1">Q: “{lastQuestion}”</p>
                  )}
                  <p className="text-[13px] leading-relaxed text-white font-medium">{tutorReply.answer}</p>
                  {tutorReply.grounded_quote && (
                    <div className="mt-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      Page evidence: “{tutorReply.grounded_quote}”
                    </div>
                  )}
                  <TrustSeal
                    compact
                    sharpness={pageSharpness}
                    groundedQuote={tutorReply.grounded_quote || tutorReply.answer}
                  />
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onResumeLesson}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Resume Lesson
                    </button>
                    {isSpeaking && (
                      <span className="text-[10px] font-semibold text-emerald-200">
                        {activeTtsSource === 'sarvam' ? 'Speaking (Bulbul v3)...' : 'Speaking...'}
                      </span>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Typed fallback drawer */}
        {typedOpen && (
          <div className="ar-glass rounded-2xl p-3 shadow-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                Ask About This Page
              </span>
              <button
                type="button"
                onClick={() => setTypedOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sliderSummary && (
                <button
                  type="button"
                  onClick={() => {
                    setTypedOpen(false);
                    onSubmitQuestion('Explain my current slider values');
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Explain my current slider values
                </button>
              )}
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setTypedOpen(false);
                    onSubmitQuestion(chip);
                  }}
                  className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-white/20"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form onSubmit={handleSend} className="flex gap-2">
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Ask a doubt from this page..."
                className="flex-1 rounded-xl border border-white/20 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400"
                aria-label="Send question"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Synced Formula Sliders Pill + Language Pill Row */}
        <div className="flex flex-col items-center gap-1.5">
          {sliderSummary && (
            <button
              type="button"
              onClick={() => onSubmitQuestion('Explain my current slider values')}
              title="Tap to ask Patram about your current slider values"
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-400/40 bg-slate-950/88 px-3 py-1 text-[10px] font-bold text-amber-200 backdrop-blur-md shadow-lg hover:border-amber-300 active:scale-[0.98]"
            >
              <SlidersHorizontal className="h-3 w-3 text-amber-400 shrink-0" />
              <span className="truncate">
                Synced with Formula Sliders: <span className="font-mono text-white">{sliderSummary}</span>
              </span>
            </button>
          )}
          <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 p-1 backdrop-blur-md shadow-lg">
            <Globe2 className="h-3 w-3 text-amber-300 ml-1.5 mr-0.5 shrink-0" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeVoiceLang(opt.id)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition whitespace-nowrap ${
                  voiceLang === opt.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Floating Barge-In Bar */}
        <div className="ar-glass rounded-full p-1.5 shadow-2xl flex items-center gap-2 border-white/20">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute tutor voice' : 'Mute tutor voice'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95"
            title={`Voice: ${voiceLabel}`}
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
          </button>

          <button
            type="button"
            onClick={isListening ? onStopListening : onInterruptAndAsk}
            className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-full px-4 text-sm font-extrabold transition active:scale-[0.98] shadow-lg ${
              isListening
                ? 'bg-rose-500 text-white shadow-rose-500/40 animate-soft-pulse'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-amber-500/35'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-4 w-4" />
                <span>Stop & Ask</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 stroke-[2.5]" />
                <span>Interrupt & Ask</span>
                {isSpeaking && <WaveformBars dark />}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTypedOpen((v) => !v)}
            aria-label="Type a question"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
