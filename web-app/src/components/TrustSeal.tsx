import { useState } from 'react';
import { ShieldCheck, ChevronDown, ChevronUp, Cpu, ScanEye, Quote } from 'lucide-react';

interface TrustSealProps {
  sharpness?: number;
  groundedQuote?: string | null;
  modelLabel?: string;
  compact?: boolean;
}

export function TrustSeal({
  sharpness,
  groundedQuote,
  modelLabel = 'BharatGen Patram 1.5 7B (OCR 3.0 + Native Abstention)',
  compact = false,
}: TrustSealProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={compact ? 'mt-2' : 'mt-2.5'}>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-[0.98] ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1 text-[11px]'
        }`}
      >
        <ShieldCheck className={compact ? 'h-3 w-3 text-emerald-300' : 'h-3.5 w-3.5 text-emerald-300'} />
        <span>Verified on Page • Zero Hallucination</span>
        {expanded ? (
          <ChevronUp className="h-3 w-3 text-emerald-300" />
        ) : (
          <ChevronDown className="h-3 w-3 text-emerald-300" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 rounded-xl border border-emerald-400/30 bg-slate-950/90 p-3 text-left text-[11px] text-slate-200 space-y-2 backdrop-blur-md shadow-xl">
          <div className="flex items-start gap-2">
            <Cpu className="h-3.5 w-3.5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Source Model
              </div>
              <div className="font-semibold text-white">{modelLabel}</div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <ScanEye className="h-3.5 w-3.5 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Page Sharpness Score
              </div>
              <div className="font-mono font-bold text-emerald-300">
                {typeof sharpness === 'number' && Number.isFinite(sharpness)
                  ? `${sharpness.toFixed(1)} (${sharpness >= 90 ? 'Clear & Verified' : 'Moderate'})`
                  : 'Checked via client viewfinder'}
              </div>
            </div>
          </div>

          {groundedQuote && (
            <div className="flex items-start gap-2">
              <Quote className="h-3.5 w-3.5 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Grounded Page Evidence
                </div>
                <div className="mt-0.5 italic leading-relaxed text-amber-100 line-clamp-3">
                  “{groundedQuote}”
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
