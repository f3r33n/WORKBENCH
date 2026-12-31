
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { DedupeResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { ColumnSelector } from '../../../components/tool-shell/ColumnSelector';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

interface RemoveDuplicatesToolProps {
  settings: WorkbenchSettings;
}

export function RemoveDuplicatesTool({ settings }: RemoveDuplicatesToolProps) {
  const input = useCsvInputState();

  const [matchAllColumns, setMatchAllColumns] = useState(true);
  const [keyColumnIndices, setKeyColumnIndices] = useState<number[]>([]);
  const [keep, setKeep] = useState<'first' | 'last'>('first');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [trimBeforeCompare, setTrimBeforeCompare] = useState(false);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: DedupeResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  // Invalidates results from operations started with older input or options.
  const requestIdRef = useRef(0);

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
  };

  const activeResult =
    resultState && resultState.sourceRef === input.parsedTable
      ? resultState.data
      : null;

  const handleRun = async () => {
    const table = input.parsedTable;

    if (!table || isRunning) return;

    const requestId = ++requestIdRef.current;

    // Capture the exact settings used for this operation.
    const options = {
      keyColumnIndices: matchAllColumns ? [] : [...keyColumnIndices],
      keep,
      caseSensitive,
      trimBeforeCompare,
    };

    setError(null);
    setResultState(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<DedupeResult>({
        type: 'dedupe',
        table,
        options,
      });

      // Ignore a result if the input or settings changed while it ran.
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
            : 'An unexpected error occurred while removing duplicates.',
        );
      }
    } finally {
      // The worker operation has settled, even if its result became stale.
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
          setKeyColumnIndices([]);
          setMatchAllColumns(true);
          input.setInputText(txt, name);
        }}
        onDelimiterChange={(nextDelimiter) => {
          invalidateOperation();
          input.setDelimiter(nextDelimiter);
        }}
        onHasHeaderRowChange={(nextHasHeaderRow) => {
          invalidateOperation();
          input.setHasHeaderRow(nextHasHeaderRow);
        }}
        onReset={() => {
          invalidateOperation();
          setKeyColumnIndices([]);
          setMatchAllColumns(true);
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            Duplicate Matching Options
          </h3>

          <ColumnSelector
            table={input.parsedTable}
            selectedIndices={keyColumnIndices}
            onChange={(next) => {
              invalidateOperation();
              setMatchAllColumns(next.length === 0);
              setKeyColumnIndices(next);
            }}
            label="Matching key columns"
            helperText="Leave on 'All Columns Active' for exact full-row matching, or pick specific key columns."
            allowAllToggle
            isAllSelected={matchAllColumns}
            onToggleAll={(all) => {
              invalidateOperation();
              setMatchAllColumns(all);

              if (all) {
                setKeyColumnIndices([]);
              }
            }}
          />

          <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span>Keep occurrence:</span>
              <select
                value={keep}
                onChange={(e) => {
                  invalidateOperation();
                  setKeep(e.target.value as 'first' | 'last');
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
              >
                <option value="first">First occurrence</option>
                <option value="last">Last occurrence</option>
              </select>
            </label>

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

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={trimBeforeCompare}
                onChange={(e) => {
                  invalidateOperation();
                  setTrimBeforeCompare(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Ignore edge spaces when matching (keeps raw cells intact)</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning || !input.parsedTable}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Checking duplicates...' : 'Remove Duplicate Rows'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant={activeResult.removedCount > 0 ? 'success' : 'info'}
            title={`Removed ${activeResult.removedCount} duplicate row${activeResult.removedCount === 1 ? '' : 's'}`}
            message={`Kept ${activeResult.keptCount} unique row${activeResult.keptCount === 1 ? '' : 's'} (kept ${keep} occurrence).`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="After Deduplication Preview"
            highlightColumnIndices={matchAllColumns ? [] : keyColumnIndices}
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `deduped-${input.fileName}` : 'deduped.csv'
            }
            summaryText={`${activeResult.removedCount} duplicate row(s) removed.`}
          />
        </div>
      )}
    </div>
  );
}
