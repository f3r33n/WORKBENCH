
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import {
  getMaxColumnCount,
  type EmptyPosition,
  type SortDataType,
  type SortDirection,
  type SortRowsResult,
} from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 6: Sort Rows

interface SortRowsToolProps {
  settings: WorkbenchSettings;
}

export function SortRowsTool({ settings }: SortRowsToolProps) {
  const input = useCsvInputState();

  const [columnIndex, setColumnIndex] = useState(0);
  const [direction, setDirection] = useState<SortDirection>('asc');
  const [dataType, setDataType] = useState<SortDataType>('text');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [emptyPosition, setEmptyPosition] = useState<EmptyPosition>('last');

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: SortRowsResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
  };

  const activeResult =
    resultState && resultState.sourceRef === input.parsedTable
      ? resultState.data
      : null;

  const maxCols = input.parsedTable
    ? getMaxColumnCount(input.parsedTable)
    : 0;

  const safeColIndex = columnIndex < maxCols ? columnIndex : 0;

  const handleRun = async () => {
    const table = input.parsedTable;

    if (
      !table ||
      input.isParsing ||
      maxCols === 0 ||
      runLockRef.current
    ) {
      return;
    }

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture the selected options for this specific operation.
    const options = {
      columnIndex: safeColIndex,
      direction,
      dataType,
      caseSensitive,
      emptyPosition,
    };

    setResultState(null);
    setError(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<SortRowsResult>({
        type: 'sort',
        table,
        options,
      });

      // Ignore results from an outdated operation.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResultState({
          sourceRef: table,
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
            : 'Sorting rows failed unexpectedly. Please try again.',
        );
      }
    } finally {
      runLockRef.current = false;
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <CsvInputPanel
        rawText={input.rawText}
        delimiter={input.delimiter}
        hasHeaderRow={input.hasHeaderRow}
        fileName={input.fileName}
        parsedTable={input.parsedTable}
        parseError={input.parseError}
        parseErrorDetails={input.parseErrorDetails}
        isProcessing={input.isParsing}
        onRawTextChange={(txt, name) => {
          invalidateOperation();
          setColumnIndex(0);
          input.setInputText(txt, name);
        }}
        onDelimiterChange={(value) => {
          invalidateOperation();
          input.setDelimiter(value);
        }}
        onHasHeaderRowChange={(value) => {
          invalidateOperation();
          input.setHasHeaderRow(value);
        }}
        onReset={() => {
          invalidateOperation();
          setColumnIndex(0);
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            Sort Configuration
          </h3>

          <div className="grid grid-cols-1 min-[460px]:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Sort by column
              </span>

              <select
                value={safeColIndex}
                onChange={(e) => {
                  invalidateOperation();
                  setColumnIndex(Number(e.target.value));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                {Array.from({ length: maxCols }, (_, i) => (
                  <option key={i} value={i}>
                    {input.parsedTable?.headers[i]?.trim() ||
                      `Column ${i + 1}`}{' '}
                    (#{i + 1})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Order
              </span>

              <select
                value={direction}
                onChange={(e) => {
                  invalidateOperation();
                  setDirection(e.target.value as SortDirection);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                <option value="asc">Ascending (A→Z / 0→9)</option>
                <option value="desc">Descending (Z→A / 9→0)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Comparison type
              </span>

              <select
                value={dataType}
                onChange={(e) => {
                  invalidateOperation();
                  setDataType(e.target.value as SortDataType);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                <option value="text">Text (Lexicographical)</option>
                <option value="numeric">Numeric</option>
                <option value="date">Date / Timestamp</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span>Empty cells:</span>

              <select
                value={emptyPosition}
                onChange={(e) => {
                  invalidateOperation();
                  setEmptyPosition(e.target.value as EmptyPosition);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
              >
                <option value="last">Place last</option>
                <option value="first">Place first</option>
              </select>
            </label>

            {dataType === 'text' && (
              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => {
                    invalidateOperation();
                    setCaseSensitive(e.target.checked);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                />

                <span>Case sensitive</span>
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={isRunning || input.isParsing || maxCols === 0}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {input.isParsing
              ? 'Parsing CSV...'
              : isRunning
                ? 'Sorting rows...'
                : 'Sort Rows'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant={activeResult.unparsedCount > 0 ? 'warning' : 'success'}
            title={`Sorted ${activeResult.rowCount} data row${activeResult.rowCount === 1 ? '' : 's'}`}
            message={
              activeResult.unparsedCount > 0
                ? `${activeResult.unparsedCount} non-empty value(s) could not be parsed as ${dataType} and were placed after valid values. Original cell values were not modified.`
                : 'Header row preserved and original cell formatting kept intact.'
            }
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Sorted CSV Preview"
            highlightColumnIndices={[safeColIndex]}
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `sorted-${input.fileName}` : 'sorted.csv'
            }
            summaryText={`Sorted ${activeResult.rowCount} row(s) (${dataType}, ${direction}).`}
          />
        </div>
      )}
    </div>
  );
}
