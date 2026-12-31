
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  Hash,
  RotateCcw,
  SpellCheck,
  Info,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  convertNumberToWords,
  type WordsCaseStyle,
} from '../../../core/converters';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

const CASE_OPTIONS: {
  id: WordsCaseStyle;
  label: string;
}[] = [
  { id: 'sentence', label: 'Sentence' },
  { id: 'title', label: 'Title Case' },
  { id: 'lower', label: 'lowercase' },
];

const EXAMPLES = [
  { label: 'Simple', value: '1234' },
  { label: 'Large', value: '1234567' },
  { label: 'Decimal', value: '45.09' },
  { label: 'Negative', value: '-2500' },
  { label: 'Zero', value: '0' },
];

export function NumberToWordsTool() {
  const [rawInput, setRawInput] = useState('');
  const [caseStyle, setCaseStyle] =
    useState<WordsCaseStyle>('sentence');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }

      copyRequestRef.current += 1;
    };
  }, []);

  const result = useMemo(() => {
    if (!rawInput.trim()) return null;
    return convertNumberToWords(rawInput, caseStyle);
  }, [rawInput, caseStyle]);

  const words = result?.ok ? result.data.words : '';

  const inputStats = useMemo(() => {
    const trimmed = rawInput.trim();
    const digits = trimmed.replace(/\D/g, '');

    return {
      characters: rawInput.length,
      digits: digits.length,
      decimalPlaces: trimmed.includes('.')
        ? trimmed.split('.')[1]?.replace(/\D/g, '').length ?? 0
        : 0,
      isNegative: trimmed.startsWith('-'),
      isDecimal: trimmed.includes('.'),
    };
  }, [rawInput]);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(false);
  };

  const updateInput = (value: string) => {
    clearCopyFeedback();
    setRawInput(value);
  };

  const handleCopy = async () => {
    if (!words) return;

    const requestId = ++copyRequestRef.current;
    const textToCopy = words;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(false);

    try {
      const success = await copyTextToClipboard(textToCopy);

      // Ignore a result belonging to an older input or copy request.
      if (requestId !== copyRequestRef.current) return;

      if (!success) {
        setCopyError(true);
        return;
      }

      setCopied(true);

      copyTimeoutRef.current = window.setTimeout(() => {
        if (requestId === copyRequestRef.current) {
          setCopied(false);
        }
        copyTimeoutRef.current = null;
      }, 1800);
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopied(false);
        setCopyError(true);
      }
    }
  };

  const handleClear = () => {
    clearCopyFeedback();
    setRawInput('');
  };

  const handleReset = () => {
    clearCopyFeedback();
    setRawInput('');
    setCaseStyle('sentence');
  };

  const handleCaseChange = (style: WordsCaseStyle) => {
    clearCopyFeedback();
    setCaseStyle(style);
  };

  return (
    <div className="space-y-3 pb-3">
      {/* Compact heading */}
      <header className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <SpellCheck className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Number to Words
          </h1>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
            Convert integers, decimals and negative numbers into English words.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Reset tool"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </header>

      {/* Input and examples */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="num-words-input"
            className="text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            Enter a number
          </label>

          <button
            type="button"
            onClick={handleClear}
            disabled={!rawInput}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <div className="relative">
          <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />

          <input
            id="num-words-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={rawInput}
            onChange={(event) => updateInput(event.target.value)}
            placeholder="e.g. 1,234,567 or -45.09"
            maxLength={256}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 font-mono text-sm font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
          <span>Integers · Decimals · Negative values</span>
          <span>{inputStats.characters}/256 characters</span>
        </div>

        <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Examples
          </p>

          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => updateInput(example.value)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-300"
              >
                {example.label}
                <span className="ml-1 font-mono text-slate-400 dark:text-slate-500">
                  {example.value}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Output capitalization */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
          Text style
        </span>

        <div className="flex flex-wrap gap-1.5">
          {CASE_OPTIONS.map((option) => {
            const active = caseStyle === option.id;

            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleCaseChange(option.id)}
                className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Empty state */}
      {!result && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-7 text-center dark:border-slate-700 dark:bg-slate-900/40">
          <SpellCheck className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
          <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Your result will appear here
          </p>
          <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
            Enter a number or choose one of the examples above.
          </p>
        </div>
      )}

      {/* Invalid input */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Unable to convert this number"
          message={result.error}
        />
      )}

      {/* Converted result */}
      {result?.ok && (
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Converted result
              </span>
            </div>

            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
              {caseStyle === 'sentence'
                ? 'Sentence case'
                : caseStyle === 'title'
                  ? 'Title Case'
                  : 'lowercase'}
            </span>
          </div>

          <div className="space-y-3 p-3">
            <p className="break-words text-sm font-semibold leading-6 text-slate-900 dark:text-slate-100">
              {result.data.words}
            </p>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold text-white transition ${
                copied
                  ? 'bg-emerald-500'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy words
                </>
              )}
            </button>

            {copyError && (
              <p
                role="status"
                className="text-center text-[10px] text-rose-600 dark:text-rose-400"
              >
                Clipboard access failed. Select and copy the result manually.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Compact input information */}
      {rawInput.trim() !== '' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          <span>
            <strong className="text-slate-700 dark:text-slate-200">
              {inputStats.digits}
            </strong>{' '}
            digits
          </span>

          <span>
            <strong className="text-slate-700 dark:text-slate-200">
              {inputStats.decimalPlaces}
            </strong>{' '}
            decimal places
          </span>

          <span>
            {inputStats.isNegative ? 'Negative' : 'Non-negative'}
            {inputStats.isDecimal ? ' decimal' : ' integer'}
          </span>
        </div>
      )}

      <div className="flex items-start gap-2 px-1 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        <p>
          Decimal digits are spoken individually after the word "point".
          Capitalization changes only the displayed text, not the value.
        </p>
      </div>
    </div>
  );
}
