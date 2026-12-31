
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  RefreshCw,
  Sparkles,
  Fingerprint,
  ShieldCheck,
  Hash,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  generateUuidBatch,
  UUID_MAX_BATCH_SIZE,
  type UuidBatchResult,
} from '../../../core/quick';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// UUID v4 Generator — Single & Batch

export function UuidGeneratorTool() {
    const copyTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);
  const [copyError, setCopyError] = useState<string | null>(null);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedIndex(null);
    setCopyError(null);
  };

  const showCopiedFeedback = (index: number | 'all') => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
    }

    setCopiedIndex(index);

    copyTimeoutRef.current = window.setTimeout(() => {
      setCopiedIndex(null);
      copyTimeoutRef.current = null;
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
  const [countInput, setCountInput] = useState('5');
  const [uppercase, setUppercase] = useState(false);
  const [result, setResult] = useState<UuidBatchResult | null>(() => {
    const initial = generateUuidBatch({ count: 5, uppercase: false });
    return initial.ok ? initial.data : null;
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | 'all' | null>(null);

    const runGenerate = (
    nextCountRaw = countInput,
    nextUpper = uppercase,
  ) => {
    clearCopyFeedback();

    const parsed = Number(nextCountRaw);
    const res = generateUuidBatch({
      count: parsed,
      uppercase: nextUpper,
    });

    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(res.error);
    }
  };

    const handleCopyOne = async (uuid: string, idx: number) => {
    const requestId = ++copyRequestRef.current;
    setCopyError(null);

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedIndex(null);

    try {
      const ok = await copyTextToClipboard(uuid);

      if (requestId !== copyRequestRef.current) return;

      if (ok) {
        showCopiedFeedback(idx);
      } else {
        setCopyError('Unable to copy this UUID. Check clipboard permissions.');
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Check browser permissions.');
      }
    }
  };

  const handleCopyAll = async () => {
    if (!result || result.uuids.length === 0) return;

    const requestId = ++copyRequestRef.current;
    setCopyError(null);

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedIndex(null);

    try {
      const ok = await copyTextToClipboard(result.uuids.join('\n'));

      if (requestId !== copyRequestRef.current) return;

      if (ok) {
        showCopiedFeedback('all');
      } else {
        setCopyError('Unable to copy the UUID list. Check clipboard permissions.');
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Check browser permissions.');
      }
    }
  };

  const handleClear = () => {
    clearCopyFeedback();
    setResult(null);
    setErrorMessage(null);
  };

  const quickCounts = [1, 5, 10, 25].filter(
    (count) => count <= UUID_MAX_BATCH_SIZE,
  );

  return (
    <div className="space-y-3.5">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Fingerprint className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              UUID Generator
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Generate unique UUID v4 identifiers in seconds.
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
          UUID v4
        </span>
      </div>

      {/* Configuration */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">

        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Generation Settings
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Choose how many identifiers to generate.
            </p>
          </div>

          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Max {UUID_MAX_BATCH_SIZE}
          </span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Batch size
            </span>

            <input
              type="number"
              min={1}
              max={UUID_MAX_BATCH_SIZE}
              value={countInput}
              onChange={(e) => setCountInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  runGenerate();
                }
              }}
              className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 pb-1 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => {
                const checked = e.target.checked;
                setUppercase(checked);

                if (result) {
                  runGenerate(countInput, checked);
                }
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Uppercase hex
          </label>
        </div>

        {/* Quick batch sizes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Quick select:
          </span>

          {quickCounts.map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => setCountInput(String(count))}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                countInput === String(count)
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/60 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {count}
            </button>
          ))}
        </div>

        <div className="flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleClear}
            disabled={!result && !errorMessage}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </button>

          <button
            type="button"
            onClick={() => runGenerate()}
            className="inline-flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            {result ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate UUIDs
              </>
            )}
          </button>
        </div>
      </section>

      {/* Error */}
      {errorMessage && (
        <AlertBanner
          variant="error"
          title="Unable to generate UUIDs"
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
      {/* Empty state */}
      {!result && !errorMessage && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <Fingerprint className="mx-auto mb-2 h-7 w-7 text-slate-400" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Ready to generate
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Select a batch size and click Generate UUIDs.
          </p>
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Result heading and actions */}
          <section className="space-y-2.5 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-500/30 dark:bg-slate-900">

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Generated identifiers
                  </h3>
                </div>

                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {result.uuids.length} UUID{result.uuids.length === 1 ? '' : 's'} ready to use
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
                    Copied all
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy all
                  </>
                )}
              </button>
            </div>

            {/* Compact stats */}
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-500/10">
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  Generated
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                  {result.uuids.length}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
                <p className="text-[10px] text-blue-700 dark:text-blue-400">
                  Characters
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-blue-800 dark:text-blue-300">
                  36
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-500/10">
                <p className="text-[10px] text-amber-700 dark:text-amber-400">
                  Format
                </p>
                <p className="mt-0.5 text-sm font-bold text-amber-800 dark:text-amber-300">
                  v4
                </p>
              </div>
            </div>

            {/* UUID list */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  UUID list
                </span>
                <span className="text-[10px] text-slate-400">
                  Click copy to copy individually
                </span>
              </div>

              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
                {result.uuids.map((id, idx) => (
                  <div
                    key={`${idx}-${id}`}
                    className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <span className="w-5 shrink-0 text-center text-[10px] font-semibold tabular-nums text-slate-400">
                      {idx + 1}
                    </span>

                    <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200">
                      {id}
                    </code>

                    <button
                      type="button"
                      onClick={() => void handleCopyOne(id, idx)}
                      aria-label={`Copy UUID ${idx + 1}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Generation method */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Generation method
              </span>
              <code className="max-w-[65%] truncate rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {result.methodUsed}
              </code>
            </div>
          </section>

          {/* UUID format details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-2 flex items-center gap-2">
              <Hash className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                UUID structure
              </h3>
            </div>

            <div className="rounded-xl bg-slate-900 p-3 text-center dark:bg-slate-950">
              <code className="break-all font-mono text-[11px] leading-relaxed text-emerald-300">
                xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
              </code>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px]">
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  32 hexadecimal digits
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  128-bit identifier
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  5 groups
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Separated by hyphens
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  Version 4
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Random-based UUID
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  Variant bits
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  RFC 4122 layout
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
