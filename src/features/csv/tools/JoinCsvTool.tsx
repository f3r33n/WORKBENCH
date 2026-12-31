
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import {
  getMaxColumnCount,
  type JoinCsvResult,
  type CsvJoinType,
} from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Join two CSV files using a shared key column.

interface JoinCsvToolProps {
  settings: WorkbenchSettings;
}

export function JoinCsvTool({ settings }: JoinCsvToolProps) {
  const leftInput = useCsvInputState();
  const rightInput = useCsvInputState();

  const [leftKeyIndex, setLeftKeyIndex] = useState(0);
  const [rightKeyIndex, setRightKeyIndex] = useState(0);
  const [joinType, setJoinType] = useState<CsvJoinType>('left');
  const [caseSensitiveKeys, setCaseSensitiveKeys] = useState(true);
  const [trimKeys, setTrimKeys] = useState(true);

  const [resultState, setResultState] = useState<{
    leftSource: unknown;
    rightSource: unknown;
    data: JoinCsvResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);

  const leftTable = leftInput.parsedTable;
  const rightTable = rightInput.parsedTable;

  const leftCols = leftTable ? getMaxColumnCount(leftTable) : 0;
  const rightCols = rightTable ? getMaxColumnCount(rightTable) : 0;

  const safeLeftKey = Math.min(
    Math.max(0, leftKeyIndex),
    Math.max(0, leftCols - 1),
  );

  const safeRightKey = Math.min(
    Math.max(0, rightKeyIndex),
    Math.max(0, rightCols - 1),
  );

  const activeResult =
    resultState &&
    resultState.leftSource === leftTable &&
    resultState.rightSource === rightTable
      ? resultState.data
      : null;

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
  };

  const handleJoin = async () => {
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

    // Capture both tables and all options for this operation.
    const options = {
      leftKeyColumnIndex: safeLeftKey,
      rightKeyColumnIndex: safeRightKey,
      joinType,
      caseSensitiveKeys,
      trimKeys,
    };

    setResultState(null);
    setError(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<JoinCsvResult>({
        type: 'join',
        left: leftTable,
        right: rightTable,
        options,
      });

      // Ignore results if an input or setting changed.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResultState({
          leftSource: leftTable,
          rightSource: rightTable,
          data: res.data,
        });
      } else {
        setError(res.error);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'The CSV join failed unexpectedly. Please try again.',
        );
      }
    } finally {
      runLockRef.current = false;
      setIsRunning(false);
    }
  };

  const getColumnLabel = (
    headers: string[],
    index: number,
  ): string => {
    return headers[index]?.trim() || `Column ${index + 1}`;
  };

  return (
    <div className="space-y-4">
      {/* Two independent CSV inputs */}
      <div className="grid grid-cols-1 min-[780px]:grid-cols-2 gap-3">
        <CsvInputPanel
          title="First CSV (Left)"
          rawText={leftInput.rawText}
          delimiter={leftInput.delimiter}
          hasHeaderRow={leftInput.hasHeaderRow}
          fileName={leftInput.fileName}
          parsedTable={leftTable}
          parseError={leftInput.parseError}
          parseErrorDetails={leftInput.parseErrorDetails}
          isProcessing={leftInput.isParsing}
          onRawTextChange={(txt, name) => {
            invalidateOperation();
            setLeftKeyIndex(0);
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
            setLeftKeyIndex(0);
            leftInput.reset();
          }}
          compact
        />

        <CsvInputPanel
          title="Second CSV (Right)"
          rawText={rightInput.rawText}
          delimiter={rightInput.delimiter}
          hasHeaderRow={rightInput.hasHeaderRow}
          fileName={rightInput.fileName}
          parsedTable={rightTable}
          parseError={rightInput.parseError}
          parseErrorDetails={rightInput.parseErrorDetails}
          isProcessing={rightInput.isParsing}
          onRawTextChange={(txt, name) => {
            invalidateOperation();
            setRightKeyIndex(0);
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
            setRightKeyIndex(0);
            rightInput.reset();
          }}
          compact
        />
      </div>

      {/* Join configuration */}
      {leftTable && rightTable && (
        <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Join Configuration
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose the matching column in each file and how unmatched rows
              should be handled.
            </p>
          </div>

          {/* Key column selectors */}
          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700 dark:text-slate-300">
                First CSV key column
              </span>
              <select
                value={safeLeftKey}
                onChange={(event) => {
                  invalidateOperation();
                  setLeftKeyIndex(Number(event.target.value));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {Array.from({ length: leftCols }, (_, index) => (
                  <option key={index} value={index}>
                    {getColumnLabel(leftTable.headers, index)} (#{index + 1})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700 dark:text-slate-300">
                Second CSV key column
              </span>
              <select
                value={safeRightKey}
                onChange={(event) => {
                  invalidateOperation();
                  setRightKeyIndex(Number(event.target.value));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {Array.from({ length: rightCols }, (_, index) => (
                  <option key={index} value={index}>
                    {getColumnLabel(rightTable.headers, index)} (#{index + 1})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Join type */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Join type
            </span>

            <div className="grid grid-cols-2 min-[520px]:grid-cols-4 gap-2">
              {(
                [
                  ['inner', 'Inner Join', 'Only matching rows'],
                  ['left', 'Left Join', 'All first-file rows'],
                  ['right', 'Right Join', 'All second-file rows'],
                  ['full', 'Full Outer', 'All rows from both'],
                ] as const
              ).map(([value, label, description]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    invalidateOperation();
                    setJoinType(value);
                  }}
                  aria-pressed={joinType === value}
                  className={`rounded-xl border p-2 text-left transition ${
                    joinType === value
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="block text-xs font-bold">{label}</span>
                  <span className="mt-0.5 block text-[10px] leading-relaxed opacity-75">
                    {description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Matching options */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={caseSensitiveKeys}
                onChange={(event) => {
                  invalidateOperation();
                  setCaseSensitiveKeys(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              Case-sensitive matching
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={trimKeys}
                onChange={(event) => {
                  invalidateOperation();
                  setTrimKeys(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              Ignore surrounding key whitespace
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
            The output keeps every column from the first CSV, then adds the
            non-key columns from the second CSV. Duplicate matching keys
            produce every matching row combination. Empty keys never match.
          </div>

          <button
            type="button"
            disabled={
              isRunning ||
              leftInput.isParsing ||
              rightInput.isParsing ||
              leftCols === 0 ||
              rightCols === 0
            }
            onClick={() => void handleJoin()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {leftInput.isParsing || rightInput.isParsing
              ? 'Parsing CSVs...'
              : isRunning
                ? 'Joining CSVs...'
                : 'Join CSV Files'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {/* Join results */}
      {activeResult && (
        <div className="space-y-3">
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Join Results
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {joinType === 'inner'
                  ? 'Only rows with matching keys are included.'
                  : joinType === 'left'
                    ? 'All first-file rows are retained.'
                    : joinType === 'right'
                      ? 'All second-file rows are retained.'
                      : 'All rows from both files are retained.'}
              </p>
            </div>

            <div className="grid grid-cols-2 min-[520px]:grid-cols-4 gap-2 text-xs">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                  Matched output rows
                </div>
                <div className="text-base font-extrabold text-emerald-950 dark:text-emerald-200">
                  {activeResult.matchedRowCount}
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50 p-2.5 dark:border-blue-900 dark:bg-blue-950/30">
                <div className="text-[11px] font-medium text-blue-800 dark:text-blue-300">
                  First-only rows
                </div>
                <div className="text-base font-extrabold text-blue-950 dark:text-blue-200">
                  {activeResult.leftOnlyRowCount}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 dark:border-amber-900 dark:bg-amber-950/30">
                <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  Second-only rows
                </div>
                <div className="text-base font-extrabold text-amber-950 dark:text-amber-200">
                  {activeResult.rightOnlyRowCount}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800">
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Total output rows
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {activeResult.table.rows.length}
                </div>
              </div>
            </div>

            <AlertBanner
              variant="success"
              message={`Join completed: ${activeResult.table.rows.length} output row(s) and ${activeResult.table.headers.length} column(s).`}
            />
          </section>

          <CsvPreviewTable
            table={activeResult.table}
            title="Joined CSV Preview"
          />

          <CsvExportBar
            table={activeResult.table}
            settings={settings}
            defaultFileName="joined.csv"
            summaryText={`${activeResult.table.rows.length} output rows • ${activeResult.table.headers.length} columns • ${joinType} join`}
          />
        </div>
      )}
    </div>
  );
}
