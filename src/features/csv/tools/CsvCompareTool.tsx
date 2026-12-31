
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, GitCompareArrows } from 'lucide-react';
import { copyTextToClipboard, downloadTextFile } from '../../../core/common/browserIO';
import {
  CSV_COMPARISON_REPORT_FILENAME,
  getMaxColumnCount,
  serializeCsvComparisonReport,
  type CsvCompareResult,
} from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 11: CSV Comparison

type DiffFilter = 'all' | 'changed' | 'added' | 'removed';

export function CsvCompareTool() {
  const leftInput = useCsvInputState();
  const rightInput = useCsvInputState();

  const [matchMode, setMatchMode] = useState<'key' | 'position'>('key');
  const [leftKeyIdx, setLeftKeyIdx] = useState(0);
  const [rightKeyIdx, setRightKeyIdx] = useState(0);
  const [caseSensitiveKeys, setCaseSensitiveKeys] = useState(true);
  const [trimKeys, setTrimKeys] = useState(false);

  const [filter, setFilter] = useState<DiffFilter>('all');
  const [diffResult, setDiffResult] = useState<CsvCompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const clearCopyTimer = () => {
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  const invalidateOperation = () => {
    requestIdRef.current += 1;

    setDiffResult(null);
    setError(null);
    setReportError(null);
    setCopiedReport(false);

    clearCopyTimer();
  };

  const leftCols = leftInput.parsedTable
    ? getMaxColumnCount(leftInput.parsedTable)
    : 0;

  const rightCols = rightInput.parsedTable
    ? getMaxColumnCount(rightInput.parsedTable)
    : 0;

  const safeLeftKey = leftKeyIdx < leftCols ? leftKeyIdx : 0;
  const safeRightKey = rightKeyIdx < rightCols ? rightKeyIdx : 0;

  const handleCompare = async () => {
    const leftTable = leftInput.parsedTable;
    const rightTable = rightInput.parsedTable;

    if (
      !leftTable ||
      !rightTable ||
      leftInput.isParsing ||
      rightInput.isParsing ||
      leftCols === 0 ||
      rightCols === 0 ||
      runLockRef.current
    ) {
      return;
    }

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture the configuration for this comparison.
    const options = {
      leftKeyColumnIndex: matchMode === 'key' ? safeLeftKey : null,
      rightKeyColumnIndex: matchMode === 'key' ? safeRightKey : null,
      caseSensitiveKeys,
      trimKeys,
    };

    setDiffResult(null);
    setError(null);
    setReportError(null);
    setIsRunning(true);
    setCopiedReport(false);
    clearCopyTimer();

    try {
      const res = await executeCsvAction<CsvCompareResult>({
        type: 'compare',
        left: leftTable,
        right: rightTable,
        options,
      });

      // Ignore results if either input or the configuration has changed.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setDiffResult(res.data);
      } else {
        setError(res.error);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'CSV comparison failed unexpectedly. Please try again.',
        );
      }
    } finally {
      runLockRef.current = false;
      setIsRunning(false);
    }
  };

  const handleCopyJsonDiff = async () => {
    if (!diffResult) return;

    const result = diffResult;
    const requestId = requestIdRef.current;

    setReportError(null);
    setCopiedReport(false);
    clearCopyTimer();

    try {
      const report = serializeCsvComparisonReport(result);
      const ok = await copyTextToClipboard(report);

      // Do not update the UI for an outdated report.
      if (
        requestId !== requestIdRef.current ||
        result !== diffResult
      ) {
        return;
      }

      if (!ok) {
        setReportError('Could not copy the comparison report. Please try again.');
        return;
      }

      setCopiedReport(true);

      copyTimerRef.current = setTimeout(() => {
        setCopiedReport(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setReportError(
          err instanceof Error
            ? err.message
            : 'Copying the comparison report failed unexpectedly.',
        );
      }
    }
  };

  const handleDownloadJsonReport = () => {
    if (!diffResult) return;

    setReportError(null);

    try {
      downloadTextFile(
        serializeCsvComparisonReport(diffResult),
        CSV_COMPARISON_REPORT_FILENAME,
        'application/json;charset=utf-8',
      );
    } catch (err) {
      setReportError(
        err instanceof Error
          ? err.message
          : 'Downloading the comparison report failed unexpectedly.',
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Stacked / Side-by-side Inputs */}
      <div className="grid grid-cols-1 min-[780px]:grid-cols-2 gap-3">
        <CsvInputPanel
          title="Baseline CSV (Left)"
          rawText={leftInput.rawText}
          delimiter={leftInput.delimiter}
          hasHeaderRow={leftInput.hasHeaderRow}
          fileName={leftInput.fileName}
          parsedTable={leftInput.parsedTable}
          parseError={leftInput.parseError}
          parseErrorDetails={leftInput.parseErrorDetails}
          isProcessing={leftInput.isParsing}
          onRawTextChange={(txt, name) => {
            invalidateOperation();
            setLeftKeyIdx(0);
            leftInput.setInputText(txt, name);
          }}
          onDelimiterChange={(value) => {
            invalidateOperation();
            leftInput.setDelimiter(value);
          }}
          onHasHeaderRowChange={(value) => {
            invalidateOperation();
            leftInput.setHasHeaderRow(value);
          }}
          onReset={() => {
            invalidateOperation();
            setLeftKeyIdx(0);
            leftInput.reset();
          }}
          compact
        />

        <CsvInputPanel
          title="Updated CSV (Right)"
          rawText={rightInput.rawText}
          delimiter={rightInput.delimiter}
          hasHeaderRow={rightInput.hasHeaderRow}
          fileName={rightInput.fileName}
          parsedTable={rightInput.parsedTable}
          parseError={rightInput.parseError}
          parseErrorDetails={rightInput.parseErrorDetails}
          isProcessing={rightInput.isParsing}
          onRawTextChange={(txt, name) => {
            invalidateOperation();
            setRightKeyIdx(0);
            rightInput.setInputText(txt, name);
          }}
          onDelimiterChange={(value) => {
            invalidateOperation();
            rightInput.setDelimiter(value);
          }}
          onHasHeaderRowChange={(value) => {
            invalidateOperation();
            rightInput.setHasHeaderRow(value);
          }}
          onReset={() => {
            invalidateOperation();
            setRightKeyIdx(0);
            rightInput.reset();
          }}
          compact
        />
      </div>

      {/* Comparison Options */}
      {leftInput.parsedTable && rightInput.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            Comparison Settings
          </h3>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="compare-mode"
                checked={matchMode === 'key'}
                onChange={() => {
                  invalidateOperation();
                  setMatchMode('key');
                }}
                className="text-emerald-600"
              />
              <span>Match rows by key column</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="compare-mode"
                checked={matchMode === 'position'}
                onChange={() => {
                  invalidateOperation();
                  setMatchMode('position');
                }}
                className="text-emerald-600"
              />
              <span>Compare row-by-row position</span>
            </label>
          </div>

          {matchMode === 'key' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="block font-semibold text-slate-700">
                    Baseline key column
                  </span>

                  <select
                    value={safeLeftKey}
                    onChange={(e) => {
                      invalidateOperation();
                      setLeftKeyIdx(Number(e.target.value));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
                  >
                    {Array.from({ length: leftCols }, (_, i) => (
                      <option key={i} value={i}>
                        {leftInput.parsedTable?.headers[i]?.trim() ||
                          `Column ${i + 1}`}{' '}
                        (#{i + 1})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block font-semibold text-slate-700">
                    Updated key column
                  </span>

                  <select
                    value={safeRightKey}
                    onChange={(e) => {
                      invalidateOperation();
                      setRightKeyIdx(Number(e.target.value));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
                  >
                    {Array.from({ length: rightCols }, (_, i) => (
                      <option key={i} value={i}>
                        {rightInput.parsedTable?.headers[i]?.trim() ||
                          `Column ${i + 1}`}{' '}
                        (#{i + 1})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caseSensitiveKeys}
                    onChange={(e) => {
                      invalidateOperation();
                      setCaseSensitiveKeys(e.target.checked);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Case-sensitive keys</span>
                </label>

                <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trimKeys}
                    onChange={(e) => {
                      invalidateOperation();
                      setTrimKeys(e.target.checked);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Trim key whitespace</span>
                </label>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={
              isRunning ||
              leftInput.isParsing ||
              rightInput.isParsing ||
              leftCols === 0 ||
              rightCols === 0
            }
            onClick={() => void handleCompare()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            {leftInput.isParsing || rightInput.isParsing
              ? 'Parsing CSVs...'
              : isRunning
                ? 'Comparing...'
                : 'Compare CSVs'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {/* Comparison Results */}
      {diffResult && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Comparison Results
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyJsonDiff()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedReport ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied Diff JSON
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Diff Report
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadJsonReport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download Report
              </button>
            </div>
          </div>

          {reportError && (
            <AlertBanner variant="error" message={reportError} />
          )}

          {diffResult.warnings.length > 0 && (
            <AlertBanner
              variant="warning"
              title="Comparison Notices"
              message="Review schema or duplicate-key notes below:"
              details={diffResult.warnings}
            />
          )}

          {/* Summary Stat Pills */}
          <div className="grid grid-cols-2 min-[460px]:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <div className="text-[11px] font-medium text-amber-800">
                Changed
              </div>
              <div className="text-base font-extrabold text-amber-900">
                {diffResult.changed.length}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
              <div className="text-[11px] font-medium text-emerald-800">
                Added
              </div>
              <div className="text-base font-extrabold text-emerald-900">
                {diffResult.added.length}
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
              <div className="text-[11px] font-medium text-rose-800">
                Removed
              </div>
              <div className="text-base font-extrabold text-rose-900">
                {diffResult.removed.length}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="text-[11px] font-medium text-slate-600">
                Unchanged
              </div>
              <div className="text-base font-extrabold text-slate-800">
                {diffResult.unchangedCount}
              </div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['all', 'All Differences'],
                ['changed', `Changed (${diffResult.changed.length})`],
                ['added', `Added (${diffResult.added.length})`],
                ['removed', `Removed (${diffResult.removed.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  filter === key
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {diffResult.changed.length === 0 &&
            diffResult.added.length === 0 &&
            diffResult.removed.length === 0 && (
              <AlertBanner
                variant="success"
                message="Both CSV datasets match completely with zero row differences."
              />
            )}

          <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
            {(filter === 'all' || filter === 'changed') &&
              diffResult.changed.slice(0, 100).map((item, idx) => (
                <div
                  key={`chg-${idx}`}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950">
                      Changed Key:{' '}
                      <code className="font-mono">{item.matchKey}</code>
                    </span>

                    <span className="text-[11px] text-amber-700">
                      Row {item.leftRowNumber} → {item.rightRowNumber}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {item.cellDiffs.map((cell, cIdx) => (
                      <div
                        key={cIdx}
                        className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
                      >
                        <span className="font-sans font-semibold text-slate-700">
                          {cell.columnName}:
                        </span>

                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-800 line-through">
                          {cell.leftValue || '(empty)'}
                        </span>

                        <span className="text-slate-400">→</span>

                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                          {cell.rightValue || '(empty)'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

            {(filter === 'all' || filter === 'added') &&
              diffResult.added.slice(0, 100).map((item, idx) => (
                <div
                  key={`add-${idx}`}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900">
                      + Added Key:{' '}
                      <code className="font-mono">{item.matchKey}</code>
                    </span>

                    <span className="text-[11px] text-emerald-700">
                      Updated Row {item.rowNumber}
                    </span>
                  </div>

                  <div className="font-mono text-[11px] text-slate-700 truncate">
                    {item.row.join(' | ')}
                  </div>
                </div>
              ))}

            {(filter === 'all' || filter === 'removed') &&
              diffResult.removed.slice(0, 100).map((item, idx) => (
                <div
                  key={`rem-${idx}`}
                  className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-900">
                      - Removed Key:{' '}
                      <code className="font-mono">{item.matchKey}</code>
                    </span>

                    <span className="text-[11px] text-rose-700">
                      Baseline Row {item.rowNumber}
                    </span>
                  </div>

                  <div className="font-mono text-[11px] text-slate-700 truncate">
                    {item.row.join(' | ')}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
