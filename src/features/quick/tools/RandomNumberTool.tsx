
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Sparkles,
  Dices,
  Hash,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  generateRandomNumbers,
  RANDOM_MAX_BATCH_SIZE,
  RANDOM_MAX_DECIMAL_PLACES,
  type RandomNumberMode,
  type RandomNumberResult,
} from '../../../core/quick';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Random Number Generator

export function RandomNumberTool() {
  const [minInput, setMinInput] = useState('1');
  const [maxInput, setMaxInput] = useState('100');
  const [mode, setMode] = useState<RandomNumberMode>('integer');
  const [decimalPlacesInput, setDecimalPlacesInput] = useState('2');
  const [countInput, setCountInput] = useState('5');

  const [result, setResult] = useState<RandomNumberResult | null>(() => {
    const initial = generateRandomNumbers({
      min: 1,
      max: 100,
      mode: 'integer',
      count: 5,
    });
    return initial.ok ? initial.data : null;
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | 'all' | null>(null);
    const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    clearCopyFeedback();
    setCopyError(null);
  };

  const invalidateResults = () => {
    clearCopyFeedback();
    setResult(null);
    setErrorMessage(null);
  };

  const showCopiedFeedback = (
    index: number | 'all',
    requestId: number,
  ) => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
    }

    setCopiedIndex(index);

    copyTimeoutRef.current = window.setTimeout(() => {
      if (copyRequestRef.current === requestId) {
        setCopiedIndex(null);
        copyTimeoutRef.current = null;
      }
    }, 1500);
  };

  useEffect(() => {
    return () => {
      copyRequestRef.current += 1;

      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);
  const runGenerate = (
    nextMin = minInput,
    nextMax = maxInput,
    nextMode = mode,
    nextPlaces = decimalPlacesInput,
    nextCount = countInput,
  ) => {
    setCopiedIndex(null);

    if (
      nextMin.trim() === '' ||
      nextMax.trim() === '' ||
      nextCount.trim() === ''
    ) {
      setResult(null);
      setErrorMessage('Enter numeric minimum, maximum, and count values.');
      return;
    }

    const res = generateRandomNumbers({
      min: Number(nextMin),
      max: Number(nextMax),
      mode: nextMode,
      decimalPlaces: Number(nextPlaces),
      count: Number(nextCount),
    });

    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(res.error);
    }
  };

    const handleCopyOne = async (val: string, idx: number) => {
    const requestId = ++copyRequestRef.current;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedIndex(null);
    setCopyError(null);

    try {
      const ok = await copyTextToClipboard(val);

      if (requestId !== copyRequestRef.current) return;

      if (ok) {
        showCopiedFeedback(idx, requestId);
      } else {
        setCopyError('Unable to copy this value. Check clipboard permissions.');
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Check browser permissions.');
      }
    }
  };

  const handleCopyAll = async () => {
    if (!result || result.values.length === 0) return;

    const requestId = ++copyRequestRef.current;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedIndex(null);
    setCopyError(null);

    try {
      const ok = await copyTextToClipboard(result.values.join('\n'));

      if (requestId !== copyRequestRef.current) return;

      if (ok) {
        showCopiedFeedback('all', requestId);
      } else {
        setCopyError('Unable to copy the results. Check clipboard permissions.');
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Check browser permissions.');
      }
    }
  };

  const handleReset = () => {
    setMinInput('1');
    setMaxInput('100');
    setMode('integer');
    setDecimalPlacesInput('2');
    setCountInput('5');

    runGenerate('1', '100', 'integer', '2', '5');
  };

  const applyRange = (min: string, max: string) => {
    invalidateResults();
    setMinInput(min);
    setMaxInput(max);
  };

  const rangePresets = [
    { label: '1–10', min: '1', max: '10' },
    { label: '1–100', min: '1', max: '100' },
    { label: '1–1000', min: '1', max: '1000' },
    { label: '-100–100', min: '-100', max: '100' },
  ];

  const countPresets = [1, 5, 10, 25].filter(
    (count) => count <= RANDOM_MAX_BATCH_SIZE,
  );

  const formatNumber = (value: string | number) =>
    Number(value).toLocaleString(undefined, {
      maximumFractionDigits: RANDOM_MAX_DECIMAL_PLACES,
    });

  return (
    <div className="space-y-3.5">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Dices className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Random Number Generator
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Generate unbiased random numbers within your range.
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
          Random
        </span>
      </div>

      {/* Main configuration */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Generation Settings
            </h3>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RefreshCw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {/* Mode selector */}
        <div className="grid grid-cols-2 gap-2">
          {(['integer', 'decimal'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { if (mode !== m) { invalidateResults();  setMode(m); }}}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold capitalize transition ${
                mode === m
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              {m} numbers
            </button>
          ))}
        </div>

        {/* Range inputs */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Number Range
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Inclusive bounds
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <label className="min-w-0 space-y-1">
              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Minimum
              </span>
              <input
                type="number"
                step={mode === 'decimal' ? 'any' : '1'}
                value={minInput}
                onChange={(e) => {invalidateResults(); setMinInput(e.target.value);}}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            <span className="pb-2 text-xs font-bold text-slate-400">TO</span>

            <label className="min-w-0 space-y-1">
              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Maximum
              </span>
              <input
                type="number"
                step={mode === 'decimal' ? 'any' : '1'}
                value={maxInput}
                onChange={(e) =>  {invalidateResults(); setMaxInput(e.target.value);}}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Presets:
            </span>

            {rangePresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyRange(preset.min, preset.max)}
                className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                  minInput === preset.min && maxInput === preset.max
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Additional settings */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
            <label className="space-y-1">
              <span className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                Number of results
              </span>
              <input
                type="number"
                min={1}
                max={RANDOM_MAX_BATCH_SIZE}
                value={countInput}
                onChange={(e) => {invalidateResults();setCountInput(e.target.value);}}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <span className="block text-[10px] text-slate-400">
                Max {RANDOM_MAX_BATCH_SIZE}
              </span>
            </label>
          </div>

          {mode === 'decimal' ? (
            <div className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
              <label className="space-y-1">
                <span className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  Decimal places
                </span>
                <input
                  type="number"
                  min={0}
                  max={RANDOM_MAX_DECIMAL_PLACES}
                  value={decimalPlacesInput}
                  onChange={(e) => {invalidateResults();setDecimalPlacesInput(e.target.value);}}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="block text-[10px] text-slate-400">
                  0–{RANDOM_MAX_DECIMAL_PLACES} places
                </span>
              </label>
            </div>
          ) : (
            <div className="flex flex-col justify-center rounded-xl border border-blue-100 bg-blue-50/70 p-2.5 dark:border-blue-500/20 dark:bg-blue-500/10">
              <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400">
                Integer mode
              </span>
              <span className="mt-1 text-[10px] leading-relaxed text-blue-600 dark:text-blue-300">
                Whole numbers only. No decimal places.
              </span>
            </div>
          )}
        </div>

        {/* Quick batch count */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Quick count:
          </span>

          {countPresets.map((count) => (
            <button
              key={count}
              type="button"
              onClick={() =>  {invalidateResults();setCountInput(String(count));}}
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition ${
                countInput === String(count)
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {count}
            </button>
          ))}
        </div>

        {/* Generate */}
        <button
          type="button"
          onClick={() => runGenerate()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          {result ? (
            <>
              <RefreshCw className="h-4 w-4" />
              Generate Again
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Random Numbers
            </>
          )}
        </button>
      </section>

      {/* Errors */}
      {errorMessage && (
        <AlertBanner
          variant="error"
          title="Unable to generate numbers"
          message={errorMessage}
        />
      )}
      {copyError && (
        <AlertBanner
          variant="error"
          title="Copy Failed"
          message={copyError}
        />
      )}

      {/* Empty state */}
      {!result && !errorMessage && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <Dices className="mx-auto mb-2 h-7 w-7 text-slate-400" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Ready to roll
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Set your range and generate random values.
          </p>
        </div>
      )}

      {/* Results */}
      {result && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-500/30 dark:bg-slate-900">

          {/* Result heading */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Generated Results
                </h3>
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                {result.rangeDescription}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-emerald-700"
            >
              {copiedIndex === 'all' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied All
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy All
                </>
              )}
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-500/10">
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                Generated
              </span>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {result.values.length}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
              <span className="text-[10px] text-blue-700 dark:text-blue-400">
                Mode
              </span>
              <p className="mt-0.5 text-sm font-bold capitalize text-blue-800 dark:text-blue-300">
                {mode}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-500/10">
              <span className="text-[10px] text-amber-700 dark:text-amber-400">
                Range
              </span>
              <p className="mt-0.5 truncate text-sm font-bold text-amber-800 dark:text-amber-300">
                {formatNumber(minInput)}–{formatNumber(maxInput)}
              </p>
            </div>
          </div>

          {/* Values */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Random values
              </span>
              <span className="text-[10px] text-slate-400">
                Select copy to copy one
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto pr-0.5">
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-1.5">
                {result.values.map((val, idx) => (
                  <div
                    key={`${idx}-${val}`}
                    className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <span className="w-5 shrink-0 text-center text-[10px] font-semibold tabular-nums text-slate-400">
                      {idx + 1}
                    </span>

                    <code className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                      {val}
                    </code>

                    <button
                      type="button"
                      onClick={() => void handleCopyOne(val, idx)}
                      aria-label={`Copy value ${idx + 1}`}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                    >
                      {copiedIndex === idx ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Result footer */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {mode === 'integer'
                ? 'Whole-number output'
                : `${decimalPlacesInput} decimal place setting`}
            </span>

            <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              {result.values.length} values
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
