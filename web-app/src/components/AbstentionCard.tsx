import { ShieldAlert, Camera, RotateCcw } from 'lucide-react';

interface AbstentionCardProps {
  reason: string | null;
  title?: string;
  compact?: boolean;
  onRescan?: () => void;
  onTrySample?: () => void;
  onDismiss?: () => void;
}

export function AbstentionCard({
  reason,
  title = 'Page Unclear — Please Rescan',
  compact = false,
  onRescan,
  onTrySample,
  onDismiss,
}: AbstentionCardProps) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border-2 border-amber-400/80 bg-amber-50 text-amber-950 shadow-xl shadow-amber-950/25 ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
          <ShieldAlert className="h-5 w-5 stroke-[2.3]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="inline-flex items-center gap-1 rounded-full bg-amber-200/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 mb-1">
            Zero-Hallucination Abstention
          </div>
          <h3 className={`${compact ? 'text-sm' : 'text-base'} font-extrabold text-amber-950`}>{title}</h3>
          <p className={`${compact ? 'text-xs' : 'text-[13px]'} mt-1 leading-relaxed text-amber-900/90`}>
            {reason ||
              'Patram 1.5 could not read part of this page clearly or found the question outside the page. Rather than guessing, it safely abstained.'}
          </p>

          {(onRescan || onTrySample || onDismiss) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {onRescan && (
                <button
                  type="button"
                  onClick={onRescan}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700 active:scale-95"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Rescan Page
                </button>
              )}
              {onTrySample && (
                <button
                  type="button"
                  onClick={onTrySample}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Try Sample Page
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-100/70 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-200"
                >
                  Resume Lesson
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
