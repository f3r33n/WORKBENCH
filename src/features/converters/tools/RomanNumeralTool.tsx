
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Eraser,
  Info,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  numberToRomanNumeral,
  ROMAN_MAX,
  ROMAN_MIN,
  romanNumeralToNumber,
} from '../../../core/converters';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

type RomanDirection = 'to-roman' | 'to-number';

type ConversionResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

const ROMAN_SYMBOLS = [
  { symbol: 'I', value: 1, name: 'One' },
  { symbol: 'V', value: 5, name: 'Five' },
  { symbol: 'X', value: 10, name: 'Ten' },
  { symbol: 'L', value: 50, name: 'Fifty' },
  { symbol: 'C', value: 100, name: 'One hundred' },
  { symbol: 'D', value: 500, name: 'Five hundred' },
  { symbol: 'M', value: 1000, name: 'One thousand' },
] as const;

const ROMAN_EXAMPLES = [
  { label: 'Small', number: '9', roman: 'IX' },
  { label: 'Year', number: '2026', roman: 'MMXXVI' },
  { label: 'Classic', number: '1994', roman: 'MCMXCIV' },
  { label: 'Large', number: '3999', roman: 'MMMCMXCIX' },
] as const;

const SUBTRACTIVE_PAIRS = [
  { roman: 'IV', value: 4 },
  { roman: 'IX', value: 9 },
  { roman: 'XL', value: 40 },
  { roman: 'XC', value: 90 },
  { roman: 'CD', value: 400 },
  { roman: 'CM', value: 900 },
] as const;

export function RomanNumeralTool() {
  const [direction, setDirection] = useState<RomanDirection>('to-roman');
  const [rawInput, setRawInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [showExamples, setShowExamples] = useState(true);
  const [copyError, setCopyError] = useState(false);

  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyRequestRef = useRef(0);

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

  const result = useMemo<ConversionResult | null>(() => {
    if (rawInput.trim() === '') return null;

    if (direction === 'to-roman') {
      const conversion = numberToRomanNumeral(rawInput);

      return conversion.ok
        ? { ok: true, value: conversion.data }
        : { ok: false, error: conversion.error };
    }

    const conversion = romanNumeralToNumber(rawInput);

    return conversion.ok
      ? { ok: true, value: String(conversion.data.value) }
      : { ok: false, error: conversion.error };
  }, [direction, rawInput]);

  const output = result?.ok ? result.value : '';
  const isValid = result?.ok === true;

  const inputStats = useMemo(() => {
    const trimmed = rawInput.trim();
    const normalized = trimmed.toUpperCase();

    return {
      characters: trimmed.length,
      letters: (normalized.match(/[IVXLCDM]/g) ?? []).length,
      normalized,
    };
  }, [rawInput]);

  const handleCopy = async () => {
    if (!output) return;

    const requestId = ++copyRequestRef.current;

    if (copyTimeoutRef.current !== null) {
      clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(false);

    try {
      const success = await copyTextToClipboard(output);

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

  const handleDirectionChange = (nextDirection: RomanDirection) => {
    if (nextDirection === direction) return;

    clearCopyFeedback();
    setDirection(nextDirection);
    setRawInput('');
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
    setDirection('to-roman');
    setRawInput('');
    setShowReference(false);
  };

  const handleExample = (example: (typeof ROMAN_EXAMPLES)[number]) => {
    clearCopyFeedback();
    setRawInput(direction === 'to-roman' ? example.number : example.roman);
  };

  const handleSymbolInsert = (symbol: string) => {
    if (direction !== 'to-number') return;

    clearCopyFeedback();
    setRawInput((previous) => previous + symbol);
  };

  return (
    <div className="space-y-3 pb-2">
      {/* Compact header */}
      <header className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-3 dark:border-emerald-900 dark:from-slate-900 dark:to-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <ArrowLeftRight className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h1 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Roman Numeral Converter
              </h1>
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                Strict validation
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
              Convert numbers and Roman numerals in either direction.
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-emerald-200/70 pt-2 text-[9px] font-medium text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Calculator className="h-3 w-3" />
            Bidirectional
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            Canonical format
          </span>
          <span>Range: {ROMAN_MIN}–{ROMAN_MAX}</span>
        </div>
      </header>

      {/* Direction selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
            Conversion direction
          </h2>
          <span className="text-[9px] text-slate-500 dark:text-slate-400">
            Select a mode
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDirectionChange('to-roman')}
            aria-pressed={direction === 'to-roman'}
            className={`rounded-lg border px-2.5 py-2 text-left transition ${
              direction === 'to-roman'
                ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-slate-800 dark:text-slate-100">
                Number → Roman
              </span>
              {direction === 'to-roman' && (
                <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
            </span>
            <span className="mt-1 block font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              2026 → MMXXVI
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleDirectionChange('to-number')}
            aria-pressed={direction === 'to-number'}
            className={`rounded-lg border px-2.5 py-2 text-left transition ${
              direction === 'to-number'
                ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-slate-800 dark:text-slate-100">
                Roman → Number
              </span>
              {direction === 'to-number' && (
                <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
            </span>
            <span className="mt-1 block font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              MMXXVI → 2026
            </span>
          </button>
        </div>
      </section>

      {/* Input */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              Enter your value
            </h2>
            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
              {direction === 'to-roman'
                ? `Whole number from ${ROMAN_MIN} to ${ROMAN_MAX}`
                : 'Enter a canonical Roman numeral'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={!rawInput}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="roman-input"
            className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {direction === 'to-roman' ? 'Standard number' : 'Roman numeral'}
          </label>

          <input
            id="roman-input"
            type="text"
            inputMode={direction === 'to-roman' ? 'numeric' : 'text'}
            autoComplete="off"
            spellCheck={false}
            value={rawInput}
            onChange={(event) => handleInputChange(event.target.value)}
            placeholder={
              direction === 'to-roman'
                ? 'e.g. 1994 or 2026'
                : 'e.g. MCMXCIV or XLII'
            }
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-base font-bold tracking-wider text-slate-900 outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
          />

          <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] text-slate-500 dark:text-slate-400">
            <span>
              {direction === 'to-roman'
                ? 'Whole numbers only'
                : 'Allowed: I, V, X, L, C, D, M'}
            </span>
            <span>{inputStats.characters} characters</span>
          </div>
        </div>

        {/* Roman symbol keypad */}
        {direction === 'to-number' && (
          <div className="space-y-1.5">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quick symbol keypad
            </p>

            <div className="grid grid-cols-7 gap-1">
              {ROMAN_SYMBOLS.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => handleSymbolInsert(item.symbol)}
                  title={`${item.name}: ${item.value}`}
                  aria-label={`Insert ${item.symbol}, value ${item.value}`}
                  className="rounded-md border border-slate-200 bg-slate-50 py-1.5 font-mono text-sm font-extrabold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40"
                >
                  {item.symbol}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Examples */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quick examples
            </p>
            <button
              type="button"
              onClick={() => setShowExamples((previous) => !previous)}
              aria-expanded={showExamples}
              className="text-[9px] font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
            >
              {showExamples ? 'Hide' : 'Show'}
            </button>
          </div>

          {showExamples && (
            <div className="grid grid-cols-2 gap-1.5">
              {ROMAN_EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => handleExample(example)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30"
                >
                  <span className="block text-[8px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {example.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    {direction === 'to-roman' ? example.number : example.roman}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Empty state */}
      {!result && (
        <section className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-4 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <h3 className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            Your result will appear here
          </h3>
          <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
            Enter a value above to convert it instantly.
          </p>
        </section>
      )}

      {/* Invalid state */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Invalid input"
          message={result.error}
        />
      )}

      {/* Successful result */}
      {result?.ok && (
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-extrabold text-emerald-900 dark:text-emerald-200">
                Conversion complete
              </span>
            </div>
            <span className="text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
              Valid result
            </span>
          </div>

          <div className="space-y-2.5 p-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
              <p className="text-[8px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Converted value
              </p>

              <div
                aria-live="polite"
                className="mt-1 break-all font-mono text-2xl font-extrabold tracking-wider text-slate-900 dark:text-white"
              >
                {result.value}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-700">
                <span className="break-all font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {direction === 'to-roman' ? rawInput.trim() : inputStats.normalized}
                </span>
                <ArrowRight className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="break-all font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {result.value}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[11px] font-extrabold text-white transition ${
                copied
                  ? 'bg-emerald-500'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied to clipboard
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy result
                </>
              )}
            </button>

            {copyError && (
              <p role="alert" className="text-center text-[9px] font-medium text-rose-600 dark:text-rose-400">
                Clipboard access failed. Please copy the result manually.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Compact input analysis */}
      {rawInput.trim() !== '' && (
        <section className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">
                Input analysis
              </span>
            </div>

            <div className="flex items-center gap-3 text-[9px] text-slate-500 dark:text-slate-400">
              <span>
                Characters: <strong className="text-slate-800 dark:text-slate-200">{inputStats.characters}</strong>
              </span>
              <span>
                Roman symbols: <strong className="text-slate-800 dark:text-slate-200">{inputStats.letters}</strong>
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 text-[9px] font-bold ${
                isValid
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {isValid ? (
                <>
                  <Check className="h-3 w-3" />
                  Valid
                </>
              ) : (
                <>
                  <X className="h-3 w-3" />
                  Invalid
                </>
              )}
            </span>
          </div>
        </section>
      )}

      {/* Roman numeral reference */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setShowReference((previous) => !previous)}
          aria-expanded={showReference}
          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-extrabold text-slate-900 dark:text-white">
                Roman numeral reference
              </span>
              <span className="mt-0.5 block text-[9px] text-slate-500 dark:text-slate-400">
                Seven symbols and subtraction rules
              </span>
            </span>
          </span>

          <span className="shrink-0 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
            {showReference ? 'Hide' : 'View'}
          </span>
        </button>

        {showReference && (
          <div className="space-y-3 border-t border-slate-100 p-3 dark:border-slate-800">
            <div className="grid grid-cols-4 gap-1.5">
              {ROMAN_SYMBOLS.map((item) => (
                <div
                  key={item.symbol}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="font-mono text-base font-extrabold text-indigo-700 dark:text-indigo-300">
                    {item.symbol}
                  </div>
                  <div className="text-[10px] font-bold text-slate-800 dark:text-slate-100">
                    {item.value.toLocaleString('en-US')}
                  </div>
                  <div className="text-[8px] text-slate-500 dark:text-slate-400">
                    {item.name}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h4 className="mb-1.5 text-[9px] font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Subtractive combinations
              </h4>

              <div className="grid grid-cols-3 gap-1.5">
                {SUBTRACTIVE_PAIRS.map((item) => (
                  <div
                    key={item.roman}
                    className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-2 py-1.5 text-center dark:border-indigo-900 dark:bg-indigo-950/30"
                  >
                    <div className="font-mono text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                      {item.roman}
                    </div>
                    <div className="text-[9px] text-slate-600 dark:text-slate-400">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 dark:border-amber-900 dark:bg-amber-950/20">
              <Info className="mt-0.5 h-3 w-3 shrink-0 text-amber-700 dark:text-amber-400" />
              <p className="text-[9px] leading-relaxed text-amber-900/80 dark:text-amber-300/80">
                In standard Roman notation, smaller values placed before
                certain larger values are subtracted. For example, IV = 4
                and IX = 9. This converter accepts canonical notation
                within its supported range.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Supported range */}
      <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2.5 dark:border-sky-900 dark:bg-sky-950/20">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-sky-600 dark:text-sky-400" />
        <p className="text-[9px] leading-relaxed text-sky-800/80 dark:text-sky-300/80">
          Supported range: {ROMAN_MIN.toLocaleString('en-US')} to{' '}
          {ROMAN_MAX.toLocaleString('en-US')}. Uses standard canonical
          Roman notation and validates repetition and subtractive combinations.
        </p>
      </div>

      {/* Reset */}
      <button
        type="button"
        onClick={handleReset}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <RotateCcw className="h-3 w-3" />
        Reset converter
      </button>
    </div>
  );
}
