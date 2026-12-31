
import { useRef, useState } from 'react';
import { Check, Copy, GitCompareArrows } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { JsonCompareResult, JsonDiffKind } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 5: JSON Compare

type ViewMode = 'summary' | 'side-by-side';
type DiffFilter = 'all' | JsonDiffKind;

const PAGE_SIZE = 50;
const COPY_MAX_ENTRIES = 500;
const COPY_MAX_FIELD_CHARS = 500;

const KIND_BADGE: Record<JsonDiffKind, { label: string; badge: string; card: string }> = {
  added: {
    label: 'Added',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    card: 'border-emerald-200 bg-emerald-50/50',
  },
  removed: {
    label: 'Removed',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    card: 'border-rose-200 bg-rose-50/50',
  },
  changed: {
    label: 'Changed',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    card: 'border-amber-200 bg-amber-50/50',
  },
  'type-changed': {
    label: 'Type Changed',
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    card: 'border-violet-200 bg-violet-50/50',
  },
};

export function JsonCompareTool() {
  const [rawLeft, setRawLeft] = useState('');
  const [leftFile, setLeftFile] = useState<string | null>(null);
  const [rawRight, setRawRight] = useState('');
  const [rightFile, setRightFile] = useState<string | null>(null);

  const [result, setResult] = useState<JsonCompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [page, setPage] = useState(0);
  const [copiedDiff, setCopiedDiff] = useState(false);

  // Invalidates any comparison whose inputs have since changed.
  const requestVersion = useRef(0);

  const invalidatePendingComparison = () => {
    requestVersion.current += 1;
    setIsRunning(false);
    setResult(null);
    setError(null);
    setErrorDetails(undefined);
    setPage(0);
    setCopiedDiff(false);
  };

  const handleCompare = async () => {
    const leftSnapshot = rawLeft;
    const rightSnapshot = rawRight;
    const requestId = ++requestVersion.current;

    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setPage(0);
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonCompareResult>({
        type: 'compare',
        rawLeft: leftSnapshot,
        rawRight: rightSnapshot,
      });

      // Do not let an outdated result replace newer input or a newer run.
      if (requestId !== requestVersion.current) return;

      if (res.ok) {
        setResult(res.data);
      } else {
        setResult(null);
        setError(res.error);
        setErrorDetails(res.details);
      }
    } catch (caught) {
      if (requestId !== requestVersion.current) return;

      setResult(null);
      setError(
        caught instanceof Error
          ? caught.message
          : 'An unexpected error occurred while comparing the JSON documents.',
      );
    } finally {
      if (requestId === requestVersion.current) {
        setIsRunning(false);
      }
    }
  };

  const handleCopyReport = async () => {
    if (!result) return;

    try {
      const exportableDifferences = result.differences
        .slice(0, COPY_MAX_ENTRIES)
        .map((diff) => ({
          path: diff.path.slice(0, COPY_MAX_FIELD_CHARS),
          kind: diff.kind,
          leftType: diff.leftType,
          rightType: diff.rightType,
          leftPreview: diff.leftPreview?.slice(0, COPY_MAX_FIELD_CHARS),
          rightPreview: diff.rightPreview?.slice(0, COPY_MAX_FIELD_CHARS),
        }));

      const report = {
        identical: result.identical,
        comparisonComplete: result.comparisonComplete,
        differencesTruncated: result.differencesTruncated,
        scannedNodeCount: result.scannedNodeCount,
        addedCount: result.addedCount,
        removedCount: result.removedCount,
        changedCount: result.changedCount,
        typeChangedCount: result.typeChangedCount,
        totalDifferences: result.totalDifferences,
        exportedDifferenceDetails: exportableDifferences.length,
        exportNote:
          result.differencesTruncated ||
          result.differences.length > COPY_MAX_ENTRIES
            ? `Only the first ${COPY_MAX_ENTRIES} retained difference details are included.`
            : 'All retained difference details are included.',
        differences: exportableDifferences,
      };

      const ok = await copyTextToClipboard(JSON.stringify(report, null, 2));

      if (ok) {
        setCopiedDiff(true);
        window.setTimeout(() => setCopiedDiff(false), 1800);
      }
    } catch {
      setError('Could not create or copy the comparison report.');
    }
  };

  const visibleDiffs =
    result?.differences.filter((diff) =>
      filter === 'all' ? true : diff.kind === filter,
    ) ?? [];

  const totalPages = Math.max(1, Math.ceil(visibleDiffs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = safePage * PAGE_SIZE;
  const pageDiffs = visibleDiffs.slice(pageStart, pageStart + PAGE_SIZE);

  const handleFilterChange = (nextFilter: DiffFilter) => {
    setFilter(nextFilter);
    setPage(0);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 min-[780px]:grid-cols-2 gap-3">
        <JsonInputPanel
          title="JSON A (Baseline)"
          rawText={rawLeft}
          fileName={leftFile}
          placeholder="Paste baseline JSON A here or drop a .json file..."
          onRawTextChange={(txt, name) => {
            setRawLeft(txt);
            if (name !== undefined) setLeftFile(name);
            invalidatePendingComparison();
          }}
          onClear={() => {
            setRawLeft('');
            invalidatePendingComparison();
          }}
          onReset={() => {
            setRawLeft('');
            setLeftFile(null);
            invalidatePendingComparison();
          }}
          compact
        />

        <JsonInputPanel
          title="JSON B (Target)"
          rawText={rawRight}
          fileName={rightFile}
          placeholder="Paste target JSON B here or drop a .json file..."
          onRawTextChange={(txt, name) => {
            setRawRight(txt);
            if (name !== undefined) setRightFile(name);
            invalidatePendingComparison();
          }}
          onClear={() => {
            setRawRight('');
            invalidatePendingComparison();
          }}
          onReset={() => {
            setRawRight('');
            setRightFile(null);
            invalidatePendingComparison();
          }}
          compact
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          Compares structurally: object key order is ignored, array order is
          preserved, and <code>null</code> is distinct from missing keys.
        </span>

        <button
          type="button"
          disabled={isRunning || !rawLeft.trim() || !rawRight.trim()}
          onClick={() => void handleCompare()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <GitCompareArrows className="h-3.5 w-3.5" />
          {isRunning ? 'Comparing...' : 'Compare JSON'}
        </button>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          title="Comparison Error"
          message={error}
          details={errorDetails}
        />
      )}

      {result && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-800">
                Comparison Summary
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {result.totalDifferences} difference
                {result.totalDifferences === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('summary')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  viewMode === 'summary'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Difference Summary
              </button>

              <button
                type="button"
                onClick={() => setViewMode('side-by-side')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  viewMode === 'side-by-side'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Formatted View
              </button>

              <button
                type="button"
                onClick={() => void handleCopyReport()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedDiff ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Diff
                  </>
                )}
              </button>
            </div>
          </div>

          {!result.comparisonComplete && (
            <AlertBanner
              variant="error"
              title="Comparison stopped at the safety limit"
              message={`The comparison inspected ${result.scannedNodeCount.toLocaleString()} nodes and stopped before finishing. The counts below are partial; identical documents cannot be confirmed.`}
            />
          )}

          {result.differencesTruncated && (
            <AlertBanner
              variant="warning"
              title="Difference details capped"
              message={`The comparison found ${result.totalDifferences.toLocaleString()} differences, but only the first ${result.differences.length.toLocaleString()} detailed entries were retained. The counts are still exact if the comparison completed.`}
            />
          )}

          {result.formattedOutputTruncated && (
            <AlertBanner
              variant="warning"
              title="Formatted preview shortened"
              message="Large input documents are shown as bounded source previews to avoid creating additional large strings. The original inputs are unchanged."
            />
          )}

          <div className="grid grid-cols-2 min-[460px]:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
              <div className="text-[11px] font-medium text-emerald-800">Added</div>
              <div className="text-base font-extrabold text-emerald-900">
                {result.addedCount}
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
              <div className="text-[11px] font-medium text-rose-800">Removed</div>
              <div className="text-base font-extrabold text-rose-900">
                {result.removedCount}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <div className="text-[11px] font-medium text-amber-800">Changed</div>
              <div className="text-base font-extrabold text-amber-900">
                {result.changedCount}
              </div>
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50 p-2.5">
              <div className="text-[11px] font-medium text-violet-800">
                Type Changed
              </div>
              <div className="text-base font-extrabold text-violet-900">
                {result.typeChangedCount}
              </div>
            </div>
          </div>

          {result.identical && (
            <AlertBanner
              variant="success"
              message="JSON A and JSON B are structurally identical."
            />
          )}

          {viewMode === 'summary' && !result.identical && (
            <>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['all', `All (${result.totalDifferences})`],
                    ['added', `Added (${result.addedCount})`],
                    ['removed', `Removed (${result.removedCount})`],
                    ['changed', `Changed (${result.changedCount})`],
                    ['type-changed', `Type Changed (${result.typeChangedCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleFilterChange(key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      filter === key
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="text-[11px] text-slate-500">
                Showing {visibleDiffs.length === 0 ? 0 : pageStart + 1}–
                {Math.min(pageStart + PAGE_SIZE, visibleDiffs.length)} of{' '}
                {visibleDiffs.length.toLocaleString()} retained matching details.
                {result.differencesTruncated &&
                  ' Some additional difference details were not retained.'}
              </div>

              <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
                {pageDiffs.map((diff, idx) => {
                  const style = KIND_BADGE[diff.kind];

                  return (
                    <div
                      key={`${diff.path}-${pageStart + idx}`}
                      className={`rounded-xl border p-3 text-xs space-y-1.5 ${style.card}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code className="font-mono font-bold text-slate-900 break-all">
                          {diff.path}
                        </code>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                        >
                          {style.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        {diff.leftPreview !== undefined && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-900 break-all">
                            A ({diff.leftType}): {diff.leftPreview}
                          </span>
                        )}

                        {diff.leftPreview !== undefined &&
                          diff.rightPreview !== undefined && (
                            <span className="text-slate-400">→</span>
                          )}

                        {diff.rightPreview !== undefined && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900 break-all">
                            B ({diff.rightType}): {diff.rightPreview}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {visibleDiffs.length > PAGE_SIZE && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>

                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Page {safePage + 1} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() =>
                      setPage((current) => Math.min(totalPages - 1, current + 1))
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {viewMode === 'side-by-side' && (
            <div className="grid grid-cols-1 min-[720px]:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  JSON A (Formatted preview)
                </div>
                <pre className="max-h-[320px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-100">
                  {result.leftFormatted}
                </pre>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  JSON B (Formatted preview)
                </div>
                <pre className="max-h-[320px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-sky-800 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-100">
                  {result.rightFormatted}
                </pre>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
