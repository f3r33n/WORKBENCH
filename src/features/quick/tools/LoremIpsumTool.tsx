
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Type,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  generateLoremIpsum,
  LOREM_LIMITS,
  type LoremResult,
  type LoremUnit,
} from '../../../core/quick';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Lorem Ipsum Generator

export function LoremIpsumTool() {
  const [unit, setUnit] = useState<LoremUnit>('paragraphs');
  const [quantityInput, setQuantityInput] = useState('3');
  const [startWithClassic, setStartWithClassic] = useState(true);
  const [seedOffset, setSeedOffset] = useState(0);

  const [result, setResult] = useState<LoremResult | null>(() => {
    const initial = generateLoremIpsum({
      unit: 'paragraphs',
      quantity: 3,
      startWithClassicIntro: true,
      seedOffset: 0,
    });

    return initial.ok ? initial.data : null;
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);
  const downloadTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(null);
  };

  const clearDownloadFeedback = () => {
    if (downloadTimeoutRef.current !== null) {
      window.clearTimeout(downloadTimeoutRef.current);
      downloadTimeoutRef.current = null;
    }

    setDownloaded(false);
    setDownloadError(null);
  };

  const invalidateGeneratedOutput = () => {
    clearCopyFeedback();
    clearDownloadFeedback();
    setResult(null);
    setErrorMessage(null);
  };

  useEffect(() => {
    return () => {
      copyRequestRef.current += 1;

      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }

      if (downloadTimeoutRef.current !== null) {
        window.clearTimeout(downloadTimeoutRef.current);
      }
    };
  }, []);

  const limits = LOREM_LIMITS[unit];

  const runGenerate = (
    nextUnit = unit,
    nextQtyRaw = quantityInput,
    nextClassic = startWithClassic,
    nextOffset = seedOffset,
  ) => {
    clearCopyFeedback();
    clearDownloadFeedback();

    const res = generateLoremIpsum({
      unit: nextUnit,
      quantity: Number(nextQtyRaw),
      startWithClassicIntro: nextClassic,
      seedOffset: nextOffset,
    });

    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(res.error);
    }
  };

  const handleUnitChange = (nextUnit: LoremUnit) => {
    if (nextUnit === unit) return;

    const defaultQty =
      nextUnit === 'paragraphs'
        ? '3'
        : nextUnit === 'sentences'
          ? '5'
          : '25';

    setUnit(nextUnit);
    setQuantityInput(defaultQty);
    invalidateGeneratedOutput();
  };

  const handleQuantityChange = (value: string) => {
    setQuantityInput(value);
    invalidateGeneratedOutput();
  };

  const handleClassicChange = (checked: boolean) => {
    setStartWithClassic(checked);
    invalidateGeneratedOutput();
  };

  const handleReset = () => {
    setUnit('paragraphs');
    setQuantityInput('3');
    setStartWithClassic(true);
    setSeedOffset(0);
    runGenerate('paragraphs', '3', true, 0);
  };

  const handleGenerateAgain = () => {
    const nextOffset = seedOffset + 1;
    setSeedOffset(nextOffset);
    runGenerate(unit, quantityInput, startWithClassic, nextOffset);
  };

  const handleCopy = async () => {
    if (!result?.outputText) return;

    clearCopyFeedback();
    const requestId = copyRequestRef.current;

    try {
      const ok = await copyTextToClipboard(result.outputText);

      if (requestId !== copyRequestRef.current) return;

      if (!ok) {
        setCopyError('Could not copy the text. Please try again.');
        return;
      }

      setCopied(true);

      copyTimeoutRef.current = window.setTimeout(() => {
        if (requestId === copyRequestRef.current) {
          setCopied(false);
          copyTimeoutRef.current = null;
        }
      }, 1500);
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Please check browser permissions.');
      }
    }
  };

  const handleDownload = () => {
    if (!result?.outputText) return;

    clearDownloadFeedback();

    let url: string | null = null;

    try {
      const blob = new Blob([result.outputText], {
        type: 'text/plain;charset=utf-8',
      });

      url = URL.createObjectURL(blob);

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `lorem-ipsum-${unit}.txt`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      const downloadUrl = url;
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      url = null;

      setDownloaded(true);

      downloadTimeoutRef.current = window.setTimeout(() => {
        setDownloaded(false);
        downloadTimeoutRef.current = null;
      }, 1500);
    } catch {
      if (url !== null) {
        URL.revokeObjectURL(url);
      }

      setDownloadError('Could not download the text. Please try again.');
    }
  };

  const quickQuantities =
    unit === 'paragraphs'
      ? [1, 3, 5, 10]
      : unit === 'sentences'
        ? [5, 10, 20, 50]
        : [25, 50, 100, 250];

  const wordsPerMinute = 200;
  const readingMinutes = result
    ? Math.max(1, Math.ceil(result.wordCount / wordsPerMinute))
    : 0;

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
            <FileText className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Lorem Ipsum Generator
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Create placeholder text for designs and layouts.
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400">
          Text Utility
        </span>
      </div>

      {/* Configuration */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div>
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Generation Settings
          </h3>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Choose the type and amount of placeholder text.
          </p>
        </div>

        {/* Unit selection */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(['paragraphs', 'sentences', 'words'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => handleUnitChange(u)}
              aria-pressed={unit === u}
              className={`rounded-lg px-2 py-2 text-[11px] font-bold capitalize transition ${
                unit === u
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
              }`}
            >
              {u}
            </button>
          ))}
        </div>

        {/* Quantity */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Number of {unit}
            </span>

            <input
              type="number"
              min={limits.min}
              max={limits.max}
              step="1"
              value={quantityInput}
              onChange={(e) => handleQuantityChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  runGenerate();
                }
              }}
              className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />

            <span className="block text-[10px] text-slate-400">
              Range: {limits.min}–{limits.max}
            </span>
          </label>

          <div className="flex flex-1 flex-wrap justify-end gap-1.5">
            {quickQuantities
              .filter((q) => q >= limits.min && q <= limits.max)
              .map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleQuantityChange(String(q))}
                  className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                    quantityInput === String(q)
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {q}
                </button>
              ))}
          </div>
        </div>

        {/* Classic intro */}
        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/70">
          <input
            type="checkbox"
            checked={startWithClassic}
            onChange={(e) => handleClassicChange(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />

          <span>
            <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Start with classic Lorem Ipsum
            </span>
            <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">
              Begin with the traditional opening phrase.
            </span>
          </span>
        </label>

        {/* Actions */}
        <div className="flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => runGenerate()}
            className="inline-flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Text
          </button>

          <button
            type="button"
            onClick={handleGenerateAgain}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
            title="Generate a different variation"
            aria-label="Generate another variation"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Errors */}
      {errorMessage && (
        <AlertBanner
          variant="error"
          title="Invalid quantity"
          message={errorMessage}
        />
      )}

      {copyError && (
        <AlertBanner
          variant="error"
          title="Copy failed"
          message={copyError}
        />
      )}

      {downloadError && (
        <AlertBanner
          variant="error"
          title="Download failed"
          message={downloadError}
        />
      )}

      {/* Results */}
      {result && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-500/30 dark:bg-slate-900">
          {/* Output header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Generated Text
                </h3>
              </div>

              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                Your placeholder content is ready.
              </p>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                {downloaded ? (
                  <>
                    <Check className="h-3 w-3" />
                    Saved
                  </>
                ) : (
                  <>
                    <Download className="h-3 w-3" />
                    .txt
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-500/10">
              <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                Paragraphs
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {result.paragraphCount}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
              <p className="text-[10px] text-blue-700 dark:text-blue-400">
                Sentences
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-blue-800 dark:text-blue-300">
                {result.sentenceCount}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-500/10">
              <p className="text-[10px] text-amber-700 dark:text-amber-400">
                Words
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-amber-800 dark:text-amber-300">
                {result.wordCount}
              </p>
            </div>
          </div>

          {/* Text preview */}
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Text Preview
              </span>
              <span className="text-[10px] text-slate-400">
                {result.outputText.length.toLocaleString()} characters
              </span>
            </div>

            <div className="max-h-80 overflow-y-auto p-3">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-6 text-slate-700 dark:text-slate-300">
                {result.outputText}
              </pre>
            </div>
          </div>

          {/* Additional details */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Approx. reading time: {readingMinutes} min
            </span>

            <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {unit} mode
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
