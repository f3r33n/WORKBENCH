import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { TrimResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { ColumnSelector } from '../../../components/tool-shell/ColumnSelector';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 4: Trim Whitespace

interface TrimWhitespaceToolProps {
  settings: WorkbenchSettings;
}

export function TrimWhitespaceTool({ settings }: TrimWhitespaceToolProps) {
  const input = useCsvInputState();

  const [applyAll, setApplyAll] = useState(true);
  const [selectedColumns, setSelectedColumns] = useState<number[]>([]);
  const [trimEdges, setTrimEdges] = useState(true);
  const [collapseInternal, setCollapseInternal] = useState(false);
  const [includeHeaders, setIncludeHeaders] = useState(false);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: TrimResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  // Prevent results from outdated operations from being displayed.
  const requestIdRef = useRef(0);

  // Prevent multiple runs before React updates the disabled button.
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

  const handleRun = async () => {
    const table = input.parsedTable;

    if (!table || runLockRef.current) return;

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture the exact options used for this operation.
    const options = {
      columnIndices: applyAll ? ('all' as const) : [...selectedColumns],
      trimEdges,
      collapseInternalWhitespace: collapseInternal,
      includeHeaders,
    };

    setError(null);
    setResultState(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<TrimResult>({
        type: 'trim',
        table,
        options,
      });

      // Ignore results if the input or settings changed while processing.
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
            : 'An unexpected error occurred while trimming whitespace.',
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
          setSelectedColumns([]);
          input.setInputText(txt, name);
        }}
        onDelimiterChange={(delimiter) => {
          invalidateOperation();
          input.setDelimiter(delimiter);
        }}
        onHasHeaderRowChange={(hasHeader) => {
          invalidateOperation();
          input.setHasHeaderRow(hasHeader);
        }}
        onReset={() => {
          invalidateOperation();
          setSelectedColumns([]);
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800">
            Whitespace Options
          </h3>

          <ColumnSelector
            table={input.parsedTable}
            selectedIndices={selectedColumns}
            onChange={(next) => {
              invalidateOperation();
              setApplyAll(next.length === 0);
              setSelectedColumns(next);
            }}
            allowAllToggle
            isAllSelected={applyAll}
            onToggleAll={(all) => {
              invalidateOperation();
              setApplyAll(all);

              if (all) {
                setSelectedColumns([]);
              }
            }}
          />

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={trimEdges}
                onChange={(e) => {
                  invalidateOperation();
                  setTrimEdges(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Trim leading & trailing whitespace</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={collapseInternal}
                onChange={(e) => {
                  invalidateOperation();
                  setCollapseInternal(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Collapse repeated internal spaces/tabs</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeHeaders}
                onChange={(e) => {
                  invalidateOperation();
                  setIncludeHeaders(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Also trim column headers</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => void handleRun()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Trimming...' : 'Trim Whitespace'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant={activeResult.modifiedCellCount > 0 ? 'success' : 'info'}
            title={`Updated ${activeResult.modifiedCellCount} cell${activeResult.modifiedCellCount === 1 ? '' : 's'}`}
            message={`Modified ${activeResult.modifiedRowCount} data row${activeResult.modifiedRowCount === 1 ? '' : 's'}.`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Trimmed CSV Preview"
            highlightColumnIndices={applyAll ? [] : selectedColumns}
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `trimmed-${input.fileName}` : 'trimmed.csv'
            }
            summaryText={`${activeResult.modifiedCellCount} cell(s) trimmed across ${activeResult.modifiedRowCount} row(s).`}
          />
        </div>
      )}
    </div>
  );
}