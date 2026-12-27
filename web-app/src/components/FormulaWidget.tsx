import { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { FormulaSpec } from '../types/pustak';
import { evaluateFormula, formatFormulaNumber } from '../utils/formulaEval';

interface FormulaWidgetProps {
  formula: FormulaSpec;
  onValuesChange?: (summary: string) => void;
}

export function FormulaWidget({ formula, onValuesChange }: FormulaWidgetProps) {
  const initialValues = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of formula.variables) {
      map[v.symbol] = v.default;
    }
    return map;
  }, [formula]);

  const [values, setValues] = useState<Record<string, number>>(initialValues);

  // Reset slider values when switching to a different formula
  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const result = useMemo(() => {
    try {
      return evaluateFormula(formula.output.expression, values);
    } catch {
      return 0;
    }
  }, [formula.output.expression, values]);

  const sliderSummary = useMemo(() => {
    const parts = formula.variables.map((v) => {
      const current = values[v.symbol] ?? v.default;
      return `${v.symbol} = ${formatFormulaNumber(current)}${v.unit ? ` ${v.unit}` : ''}`;
    });
    return `${parts.join(', ')} → ${formula.output.symbol} = ${formatFormulaNumber(result)}${formula.output.unit ? ` ${formula.output.unit}` : ''}`;
  }, [formula, values, result]);

  useEffect(() => {
    onValuesChange?.(sliderSummary);
  }, [sliderSummary, onValuesChange]);

  const barPercent = Math.min(100, Math.max(4, (Math.abs(result) / Math.max(1, formula.output.max_bar || 100)) * 100));

  return (
    <div className="ar-glass rounded-2xl p-4 text-white shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wide text-amber-200 uppercase">
              Change a Number
            </div>
            <div className="text-[11px] text-slate-300">{formula.name}</div>
          </div>
        </div>
        <div className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-200">
          {formula.expression_latex}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-3">
        {formula.variables.map((v) => {
          const current = values[v.symbol] ?? v.default;
          return (
            <div key={v.symbol}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-200">
                  {v.label} <span className="font-mono text-amber-300">({v.symbol})</span>
                </span>
                <span className="font-mono font-bold text-white">
                  {formatFormulaNumber(current)} {v.unit}
                </span>
              </div>
              <input
                type="range"
                min={v.min}
                max={v.max}
                step={v.step}
                value={current}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    [v.symbol]: Number(e.target.value),
                  }))
                }
                className="pustak-slider w-full"
                aria-label={`${v.label} (${v.symbol})`}
              />
            </div>
          );
        })}
      </div>

      {/* Live Output + Visual Bar */}
      <div className="mt-4 rounded-xl border border-white/15 bg-slate-950/60 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-xs font-semibold text-slate-300">
            {formula.output.label} ({formula.output.symbol})
          </div>
          <div className="font-mono text-xl font-extrabold text-amber-300 transition-all">
            {formatFormulaNumber(result)}{' '}
            <span className="text-xs font-semibold text-amber-200/80">{formula.output.unit}</span>
          </div>
        </div>

        <div className="mt-2 h-3.5 w-full overflow-hidden rounded-full bg-white/10 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 transition-all duration-150"
            style={{ width: `${barPercent}%` }}
          />
        </div>

        {formula.tip && (
          <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0 mt-0.5" />
            <span>{formula.tip}</span>
          </div>
        )}
      </div>
    </div>
  );
}
