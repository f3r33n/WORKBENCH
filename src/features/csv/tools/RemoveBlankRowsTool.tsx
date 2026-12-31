
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { BlankRowMode, RemoveBlankRowsResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 3: Remove Blank Rows

interface RemoveBlankRowsToolProps {
  settings: WorkbenchSettings;
}

export function RemoveBlankRowsTool({ settings }: RemoveBlankRowsToolProps) {
  const input = useCsvInputState();

  const [mode, setMode] = useState<BlankRowMode>('empty-or-whitespace');

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: RemoveBlankRowsResult;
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

  const handleRun = async () => {
    const table = input.parsedTable;

    // Do not process an outdated table while a new input is being parsed.
    if (!table || input.isParsing || runLockRef.current) return;

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;
    const currentMode = mode;

    setResultState(null);
    setError(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<RemoveBlankRowsResult>({
        type: 'removeBlank',
        table,
        mode: currentMode,
      });

      // Ignore results if the input or settings changed during processing.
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
            : 'Removing blank rows failed unexpectedly. Please try again.',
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
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-800">
            Blank Row Definition
          </h3>

          <div className="space-y-2 text-xs">
            <label className="flex items-start gap-2 rounded-xl border border-slate-200 p-2.5 cursor-pointer hover:bg-slate-50">
              <input
                type="radio"
                name="blank-mode"
                checked={mode === 'empty-or-whitespace'}
                onChange={() => {
                  invalidateOperation();
                  setMode('empty-or-whitespace');
                }}
                className="mt-0.5 text-emerald-600"
              />
              <div>
                <div className="font-semibold text-slate-800">
                  Empty or whitespace-only cells (Recommended)
                </div>
                <div className="text-[11px] text-slate-500">
                  Removes a row only if every cell is empty or contains only
                  spaces/tabs. Rows with values such as <code>0</code> or{' '}
                  <code>false</code> are always preserved.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2 rounded-xl border border-slate-200 p-2.5 cursor-pointer hover:bg-slate-50">
              <input
                type="radio"
                name="blank-mode"
                checked={mode === 'strictly-empty'}
                onChange={() => {
                  invalidateOperation();
                  setMode('strictly-empty');
                }}
                className="mt-0.5 text-emerald-600"
              />
              <div>
                <div className="font-semibold text-slate-800">
                  Strictly empty cells only
                </div>
                <div className="text-[11px] text-slate-500">
                  Removes a row only if every cell has zero characters (
                  <code>""</code>). Rows containing spaces are kept.
                </div>
              </div>
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning || input.isParsing}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {input.isParsing
              ? 'Parsing CSV...'
              : isRunning
                ? 'Scanning rows...'
                : 'Remove Blank Rows'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant={activeResult.removedCount > 0 ? 'success' : 'info'}
            title={`Removed ${activeResult.removedCount} blank row${activeResult.removedCount === 1 ? '' : 's'}`}
            message={`${activeResult.keptCount} non-blank data row${activeResult.keptCount === 1 ? '' : 's'} kept.`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Cleaned CSV Preview"
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName
                ? `no-blanks-${input.fileName}`
                : 'no-blanks.csv'
            }
            summaryText={`${activeResult.removedCount} blank row(s) removed.`}
          />
        </div>
      )}
    </div>
  );
}
