import { X, History, Trash2, ArrowUpRight, BookOpen, ClipboardCheck, SlidersHorizontal } from 'lucide-react';
import { SavedScan, formatRelativeTime } from '../utils/scanLibrary';

interface ScanLibraryDrawerProps {
  open: boolean;
  scans: SavedScan[];
  onClose: () => void;
  onReopen: (scan: SavedScan) => void;
  onDelete: (id: string) => void;
}

export function ScanLibraryDrawer({
  open,
  scans,
  onClose,
  onReopen,
  onDelete,
}: ScanLibraryDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Saved Scans Library"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[84dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Saved Scans ({scans.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                Stored offline in your browser • Reopen in 1 tap
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved scans"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scan Cards */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 pb-safe">
          {scans.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-6 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-slate-500 mb-2" />
              <div className="text-sm font-bold text-slate-200">No saved scans yet</div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Every textbook page you analyze is saved here automatically so you can revise offline without waiting on the GPU.
              </p>
            </div>
          ) : (
            scans.map((scan) => {
              const quizCount = scan.lesson.quiz?.length ?? 0;
              const hasFormula = Boolean(scan.lesson.formula);
              return (
                <div
                  key={scan.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-2.5 hover:border-amber-400/35 transition"
                >
                  <img
                    src={scan.thumbnailDataUrl}
                    alt={scan.title}
                    className="h-20 w-14 shrink-0 rounded-xl object-cover border border-white/10 bg-slate-800"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="truncate text-sm font-extrabold text-white">{scan.title}</div>
                    <div className="truncate text-[11px] text-amber-200/80">{scan.subject}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                      <span>{formatRelativeTime(scan.savedAt)}</span>
                      {hasFormula && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-amber-200">
                          <SlidersHorizontal className="h-2.5 w-2.5" />
                          Formula
                        </span>
                      )}
                      {quizCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-emerald-200">
                          <ClipboardCheck className="h-2.5 w-2.5" />
                          {quizCount} Qs
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onReopen(scan)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400 active:scale-95"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(scan.id)}
                      aria-label={`Delete ${scan.title}`}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200 active:scale-95"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
