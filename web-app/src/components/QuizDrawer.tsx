import { useState } from 'react';
import { X, CheckCircle2, XCircle, Trophy, RotateCcw, ClipboardCheck } from 'lucide-react';
import { QuizQuestion } from '../types/pustak';

interface QuizDrawerProps {
  open: boolean;
  pageTitle?: string;
  questions: QuizQuestion[];
  onClose: () => void;
}

export function QuizDrawer({ open, pageTitle, questions, onClose }: QuizDrawerProps) {
  const [answers, setAnswers] = useState<Record<number, number>>({});

  if (!open) return null;

  const answeredCount = Object.keys(answers).length;
  const total = questions.length;
  const score = questions.reduce(
    (acc, q, idx) => acc + (answers[idx] === q.correct_index ? 1 : 0),
    0
  );
  const allAnswered = total > 0 && answeredCount === total;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl border border-white/15 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">3-Question Page Quiz</h2>
              <p className="text-[11px] text-slate-400">
                Strictly grounded on {pageTitle || 'your scanned page'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Questions List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {total === 0 ? (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-center text-sm text-amber-200">
              No quiz questions were generated for this page. Try a sample NCERT page or rescan more clearly.
            </div>
          ) : (
            questions.map((q, qIdx) => {
              const selected = answers[qIdx];
              const isAnswered = selected !== undefined;
              const isCorrect = selected === q.correct_index;

              return (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 p-4"
                >
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                    <span>Question {qIdx + 1} of {total}</span>
                  </div>
                  <p className="text-sm font-semibold text-white leading-snug mb-3">
                    {q.question}
                  </p>

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isThisSelected = selected === optIdx;
                      const isThisCorrect = optIdx === q.correct_index;

                      let cls =
                        'border-slate-700/90 bg-slate-900/80 text-slate-200 hover:border-amber-400/60';
                      if (isAnswered) {
                        if (isThisCorrect) {
                          cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                        } else if (isThisSelected && !isThisCorrect) {
                          cls = 'border-rose-400 bg-rose-500/20 text-rose-100';
                        } else {
                          cls = 'border-slate-800 bg-slate-900/40 text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                          className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition active:scale-[0.99] disabled:cursor-default ${cls}`}
                        >
                          <span>{opt}</span>
                          {isAnswered && isThisCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          )}
                          {isAnswered && isThisSelected && !isThisCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`mt-3 rounded-xl p-2.5 text-xs leading-relaxed ${
                        isCorrect
                          ? 'bg-emerald-500/15 text-emerald-200'
                          : 'bg-amber-500/15 text-amber-200'
                      }`}
                    >
                      <span className="font-bold">{isCorrect ? 'Correct! ' : 'Good try! '}</span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer score summary */}
        <div className="border-t border-white/10 px-5 py-3.5 pb-safe bg-slate-950/80">
          {allAnswered ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">
                    Score: {score} / {total}
                  </div>
                  <div className="text-[11px] text-amber-200">
                    {score === total
                      ? 'Mastered this page!'
                      : score >= 2
                      ? 'Great job — review the highlighted note.'
                      : 'Replay the steps and try once more!'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Answered {answeredCount} / {total}</span>
              <span className="font-semibold text-emerald-300">Instant Score: {score}/{answeredCount || 0}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
