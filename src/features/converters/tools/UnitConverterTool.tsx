
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  Copy,
  Eraser,
  RotateCcw,
  Ruler,
  Sparkles,
  X,
} from 'lucide-react';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  convertUnitValue,
  getUnitsForCategory,
  UNIT_CATEGORIES,
  type UnitCategory,
} from '../../../core/converters';

const INITIAL_CATEGORY: UnitCategory = 'length';
const MAX_INPUT_LENGTH = 256;

export function UnitConverterTool() {
  const [category, setCategory] = useState<UnitCategory>(INITIAL_CATEGORY);
  const [rawInput, setRawInput] = useState('');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('km');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyRequestRef = useRef(0);

  const units = useMemo(
    () => getUnitsForCategory(category),
    [category],
  );

  const result = useMemo(() => {
    if (!rawInput.trim()) return null;

    return convertUnitValue(rawInput, category, fromUnit, toUnit);
  }, [rawInput, category, fromUnit, toUnit]);

  const formattedResult = useMemo(() => {
    if (!result?.ok) return '';

    return new Intl.NumberFormat('en', {
      maximumSignificantDigits: 12,
    }).format(Object.is(result.data, -0) ? 0 : result.data);
  }, [result]);

  const fromDefinition = units.find((unit) => unit.id === fromUnit);
  const toDefinition = units.find((unit) => unit.id === toUnit);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(false);
  };

  useEffect(() => {
    return () => {
      copyRequestRef.current += 1;

      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCategoryChange = (nextCategory: UnitCategory) => {
    if (nextCategory === category) return;

    const nextUnits = getUnitsForCategory(nextCategory);

    clearCopyFeedback();
    setCategory(nextCategory);
    setFromUnit(nextUnits[0]?.id ?? '');
    setToUnit(nextUnits[1]?.id ?? nextUnits[0]?.id ?? '');
  };

  const handleSwap = () => {
    clearCopyFeedback();
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const handleInputChange = (value: string) => {
    clearCopyFeedback();
    setRawInput(value);
  };

  const handleClear = () => {
    clearCopyFeedback();
    setRawInput('');
  };

  const handleReset = () => {
    clearCopyFeedback();
    setCategory(INITIAL_CATEGORY);
    setFromUnit('m');
    setToUnit('km');
    setRawInput('');
  };

  const handleCopy = async () => {
    if (!result?.ok || !toDefinition) return;

    const requestId = ++copyRequestRef.current;

    if (copyTimeoutRef.current !== null) {
      clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(false);

    try {
      const success = await copyTextToClipboard(
        `${formattedResult} ${toDefinition.symbol}`,
      );

      if (requestId !== copyRequestRef.current) return;

      if (!success) {
        setCopyError(true);
        return;
      }

      setCopied(true);

      copyTimeoutRef.current = setTimeout(() => {
        if (requestId === copyRequestRef.current) {
          setCopied(false);
        }

        copyTimeoutRef.current = null;
      }, 1800);
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError(true);
        setCopied(false);
      }
    }
  };

  const hasInput = rawInput.trim() !== '';

  return (
    <div className="space-y-3 pb-2">
      {/* Header */}
      <header className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-3 dark:border-emerald-900 dark:from-slate-900 dark:to-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Ruler className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Unit Conversion Calculator
            </h2>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
              Convert measurements across seven categories.
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-emerald-200/70 pt-2 text-[9px] font-medium text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <span>7 categories</span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Live results
          </span>
          <span>100% local</span>
        </div>
      </header>

      {/* Categories */}
      <section className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              Measurement category
            </h3>
            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
              Choose what you want to convert.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[9px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 min-[520px]:grid-cols-4">
          {UNIT_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleCategoryChange(item.id)}
              aria-pressed={category === item.id}
              className={`rounded-lg border px-2.5 py-2 text-left text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                category === item.id
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/60 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-emerald-800'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </section>

      {/* Conversion input and units */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              Enter a value
            </h3>
            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
              Supports decimals and scientific notation.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={!rawInput}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[9px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="unit-converter-input"
            className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            Numeric value
          </label>

          <input
            id="unit-converter-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_INPUT_LENGTH}
            value={rawInput}
            onChange={(event) => handleInputChange(event.target.value)}
            placeholder="Enter a value, e.g. 12.5"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-base font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5">
          <div className="min-w-0 space-y-1">
            <label
              htmlFor="unit-converter-from"
              className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              From
            </label>

            <select
              id="unit-converter-from"
              value={fromUnit}
              onChange={(event) => {
                clearCopyFeedback();
                setFromUnit(event.target.value);
              }}
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2.5 text-[10px] font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name} ({unit.symbol})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap conversion units"
            title="Swap units"
            disabled={!fromDefinition || !toDefinition}
            className="mb-0.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            <ArrowDownUp className="h-4 w-4" />
          </button>

          <div className="min-w-0 space-y-1">
            <label
              htmlFor="unit-converter-to"
              className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              To
            </label>

            <select
              id="unit-converter-to"
              value={toUnit}
              onChange={(event) => {
                clearCopyFeedback();
                setToUnit(event.target.value);
              }}
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2.5 text-[10px] font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name} ({unit.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasInput && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[9px] dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              {rawInput.length} / {MAX_INPUT_LENGTH} characters
            </span>
            {result?.ok ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                <Check className="h-3 w-3" />
                Valid input
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                <X className="h-3 w-3" />
                Check input
              </span>
            )}
          </div>
        )}
      </section>

      {/* Validation error */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Conversion not available"
          message={result.error}
        />
      )}

      {/* Result */}
      <section
        aria-live="polite"
        className="overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:border-emerald-900 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800"
      >
        <div className="flex items-center justify-between gap-2 border-b border-emerald-200/70 px-3 py-2.5 dark:border-slate-700">
          <div>
            <h3 className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Converted result
            </h3>
            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
              {fromDefinition?.symbol ?? '—'} to {toDefinition?.symbol ?? '—'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!result?.ok}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[9px] font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="px-3 py-4">
          {result?.ok ? (
            <>
              <div className="break-words font-mono text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {formattedResult}
                <span className="ml-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  {toDefinition?.symbol}
                </span>
              </div>

              <p className="mt-2 break-words text-[10px] text-slate-500 dark:text-slate-400">
                {rawInput.trim()} {fromDefinition?.symbol} = {formattedResult}{' '}
                {toDefinition?.symbol}
              </p>
            </>
          ) : (
            <div className="py-2 text-center text-[10px] text-slate-500 dark:text-slate-400">
              Enter a valid value to see the converted result.
            </div>
          )}
        </div>
      </section>

      {copyError && (
        <AlertBanner
          variant="warning"
          message="The result could not be copied. Check your browser clipboard permissions."
        />
      )}

      <p className="px-1 text-center text-[9px] text-slate-500 dark:text-slate-400">
        All conversions run locally. No network connection is required.
      </p>
    </div>
  );
}
