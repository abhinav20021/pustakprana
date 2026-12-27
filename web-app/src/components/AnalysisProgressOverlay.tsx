import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';

interface AnalysisProgressOverlayProps {
  isLiveGpu: boolean;
}

const STAGES = [
  { label: 'Optimizing & uploading photo', atSec: 0 },
  { label: 'Reading text & diagram (Patram 1.5)', atSec: 3 },
  { label: 'Building interactive steps & formula', atSec: 12 },
  { label: 'Preparing 3-question grounded quiz', atSec: 22 },
];

const TIPS = [
  'Zero-hallucination guardrail active — blurry pages trigger a safe rescan alert.',
  'Tip: Once ready, tap “Interrupt & Ask” to talk in English or Hinglish!',
  'Tip: Tap any node in the animated diagram to jump directly to that step.',
  'Powered by BharatGen Patram 1.5 + Sarvam AI (Saaras v3 & Bulbul v3).',
];

export function AnalysisProgressOverlay({ isLiveGpu }: AnalysisProgressOverlayProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  // Determine current stage index cleanly from elapsed seconds
  const activeStageIdx = (() => {
    if (!isLiveGpu) return Math.min(STAGES.length - 1, Math.floor(elapsedSec * 2));
    let idx = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (elapsedSec >= STAGES[i].atSec) idx = i;
    }
    return idx;
  })();

  // Asymptotic progress bar: moves briskly early, eases smoothly up to 94% until response returns
  const progress = isLiveGpu
    ? Math.min(94, Math.round(94 * (1 - Math.exp(-elapsedSec / 18))))
    : Math.min(90, 25 + elapsedSec * 60);

  const tip = TIPS[Math.floor(elapsedSec / 5) % TIPS.length];

  return (
    <div className="absolute inset-0 rounded-2xl bg-slate-950/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-left">
      <div className="w-full max-w-xs space-y-4">
        {/* Header + Elapsed Timer */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-white leading-tight">
                {isLiveGpu ? 'Reading Textbook Page' : 'Preparing Sample Lesson'}
              </div>
              <div className="text-[10px] font-medium text-amber-200/80">
                {isLiveGpu ? 'Live Kaggle GPU inference' : 'Instant Demo Mode'}
              </div>
            </div>
          </div>
          <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
            {elapsedSec}s
          </span>
        </div>

        {/* Smooth Progress Bar */}
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-500 ease-out"
              style={{ width: `${Math.max(8, progress)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-semibold text-slate-400">
            <span>{progress}%</span>
            <span>{elapsedSec > 25 && isLiveGpu ? 'Almost done — finishing JSON...' : 'Usually ~15–35s on T4'}</span>
          </div>
        </div>

        {/* Live Step Checklist */}
        <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-900/75 p-3">
          {STAGES.map((stage, idx) => {
            const done = idx < activeStageIdx;
            const current = idx === activeStageIdx;
            return (
              <div
                key={stage.label}
                className={`flex items-center gap-2 text-[11px] font-medium transition-opacity ${
                  done ? 'text-emerald-300' : current ? 'text-white font-semibold' : 'text-slate-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : current ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 text-amber-400 animate-spin" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 flex items-center justify-center">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                  </span>
                )}
                <span>{stage.label}</span>
              </div>
            );
          })}
        </div>

        {/* Rotating Micro-Tip */}
        <p className="text-center text-[10px] leading-relaxed text-slate-300/90 min-h-[2.4em]">
          {tip}
        </p>
      </div>
    </div>
  );
}
