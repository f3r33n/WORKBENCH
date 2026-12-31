
import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Percent,
  RotateCcw,
  Calculator,
  Info,
  Sparkles,
} from 'lucide-react';

import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  calculatePercentage,
  type PercentageMode,
} from '../../../core/calculators';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

const MODES: Array<{
  id: PercentageMode;
  label: string;
  description: string;
  labelA: string;
  labelB: string;
  placeholderA: string;
  placeholderB: string;
}> = [
  {
    id: 'percent-of',
    label: 'Percentage of',
    description: 'Find a percentage of a given number.',
    labelA: 'Percentage (%)',
    labelB: 'Value',
    placeholderA: 'e.g. 15',
    placeholderB: 'e.g. 200',
  },
  {
    id: 'what-percent',
    label: 'What percent?',
    description: 'Find what percentage one number is of another.',
    labelA: 'Part',
    labelB: 'Total',
    placeholderA: 'e.g. 30',
    placeholderB: 'e.g. 200',
  },
  {
    id: 'percent-increase',
    label: 'Increase',
    description: 'Calculate the value after a percentage increase.',
    labelA: 'Original Value',
    labelB: 'Increase (%)',
    placeholderA: 'e.g. 100',
    placeholderB: 'e.g. 20',
  },
  {
    id: 'percent-decrease',
    label: 'Decrease',
    description: 'Calculate the value after a percentage decrease.',
    labelA: 'Original Value',
    labelB: 'Decrease (%)',
    placeholderA: 'e.g. 100',
    placeholderB: 'e.g. 20',
  },
  {
    id: 'percent-difference',
    label: 'Difference',
    description: 'Compare two values using percentage difference.',
    labelA: 'First Value (A)',
    labelB: 'Second Value (B)',
    placeholderA: 'e.g. 80',
    placeholderB: 'e.g. 100',
  },
];

export function PercentageCalculatorTool() {
  const [mode, setMode] = useState<PercentageMode>('percent-of');
  const [inputA, setInputA] = useState('15');
  const [inputB, setInputB] = useState('200');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const activeMeta = MODES.find((item) => item.id === mode) ?? MODES[0]!;

  const result = useMemo(() => {
    if (inputA.trim() === '' || inputB.trim() === '') {
      return null;
    }

    const a = Number(inputA);
    const b = Number(inputB);



    return calculatePercentage({ mode, a, b });
  }, [mode, inputA, inputB]);

  const handleModeChange = (nextMode: PercentageMode) => {
    setMode(nextMode);
    setCopied(false);
    setCopyError(false);
  };

  const handleReset = () => {
    setMode('percent-of');
    setInputA('');
    setInputB('');
    setCopied(false);
    setCopyError(false);
  };

  const handleCopy = async () => {
    if (!result?.ok) return;

    const success = await copyTextToClipboard(result.data.primaryFormatted);

    setCopied(success);
    setCopyError(!success);
  };

  const handleInputChange = (
    setter: (value: string) => void,
    value: string,
  ) => {
    setter(value);
    setCopied(false);
    setCopyError(false);
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950">
            <Percent className="h-5 w-5" />
          </div>
          <span className="text-xs font-extrabold uppercase tracking-wider">
            Percentage Calculator
          </span>
        </div>

        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Calculate percentages easily
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Calculate percentages, increases, decreases and differences.
        </p>
      </div>

      {/* Calculation Modes */}
      <section className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              Choose Calculation
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Select what you want to calculate.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-2 min-[520px]:grid-cols-3">
          {MODES.map((item) => {
            const active = mode === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                aria-pressed={active}
                className={`min-w-0 rounded-xl border px-3 py-3 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <div className="text-xs font-extrabold leading-snug">
                  {item.label}
                </div>
                {active && (
                  <div className="mt-1 text-[10px] font-medium opacity-75">
                    Selected
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Mode Description */}
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 dark:bg-emerald-950/40">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
            {activeMeta.description}
          </p>
        </div>

        {/* Input Fields */}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">

          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {activeMeta.labelA}
            </span>

            <input
              type="number"
              step="any"
              value={inputA}
              onChange={(e) => handleInputChange(setInputA, e.target.value)}
              placeholder={activeMeta.placeholderA}
              className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
            />
          </label>

          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {activeMeta.labelB}
            </span>

            <input
              type="number"
              step="any"
              value={inputB}
              onChange={(e) => handleInputChange(setInputB, e.target.value)}
              placeholder={activeMeta.placeholderB}
              className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
            />
          </label>
        </div>
      </section>

      {/* Empty State */}
      {(!inputA.trim() || !inputB.trim()) && (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-8 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
            <Calculator className="h-6 w-6" />
          </div>

          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            Enter your values
          </h3>

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Fill in both fields above to see your percentage calculation.
          </p>
        </section>
      )}

      {/* Invalid Input */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Unable to Calculate"
          message={result.error}
        />
      )}

      {/* Successful Result */}
      {result?.ok && (
        <section className="space-y-4">

          {/* Main Result Card */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-800/60 dark:bg-gradient-to-br dark:from-emerald-950 dark:via-slate-900 dark:to-slate-800">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />

            <div className="relative space-y-4">

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Calculation Result
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Result
                    </>
                  )}
                </button>
              </div>

              <div className="break-words font-mono text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                {result.data.primaryFormatted}
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-white/10">
                <p className="text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.data.summary}
                </p>
              </div>
            </div>
          </div>

          {/* Formula Details */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Calculation Breakdown
              </h3>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Formula Used
              </div>

              <div className="mt-2 break-words font-mono text-sm font-bold leading-relaxed text-slate-800 dark:text-slate-100">
                {result.data.formula}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                What this means
              </div>

              <p className="mt-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-200">
                {result.data.summary}
              </p>
            </div>
          </div>
        </section>
      )}

      {copyError && (
        <AlertBanner
          variant="error"
          message="Could not copy the result. Please try again."
        />
      )}
    </div>
  );
}
