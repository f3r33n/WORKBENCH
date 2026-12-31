
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { MergeColumnsResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { ColumnSelector } from '../../../components/tool-shell/ColumnSelector';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 8: Merge Columns

interface MergeColumnsToolProps {
  settings: WorkbenchSettings;
}

export function MergeColumnsTool({ settings }: MergeColumnsToolProps) {
  const input = useCsvInputState();

  const [selectedColumns, setSelectedColumns] = useState<number[]>([]);
  const [separator, setSeparator] = useState(' ');
  const [outputColumnName, setOutputColumnName] = useState('merged_column');
  const [skipEmptyValues, setSkipEmptyValues] = useState(true);
  const [replaceSourceColumns, setReplaceSourceColumns] = useState(false);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: MergeColumnsResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);

  const activeResult =
    resultState && resultState.sourceRef === input.parsedTable
      ? resultState.data
      : null;

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
  };

  const handleRun = async () => {
    const table = input.parsedTable;

    if (
      !table ||
      input.isParsing ||
      selectedColumns.length === 0 ||
      runLockRef.current
    ) {
      return;
    }

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture the current settings so the result belongs to this operation.
    const options = {
      columnIndices: [...selectedColumns],
      separator,
      outputColumnName,
      skipEmptyValues,
      replaceSourceColumns,
    };

    setResultState(null);
    setError(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<MergeColumnsResult>({
        type: 'mergeColumns',
        table,
        options,
      });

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
            : 'The column merge failed unexpectedly. Please try again.',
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
          setSelectedColumns([]);
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            Merge Configuration
          </h3>

          <ColumnSelector
            table={input.parsedTable}
            selectedIndices={selectedColumns}
            onChange={(columns) => {
              invalidateOperation();
              setSelectedColumns(columns);
            }}
            label="Select columns to merge (in join order)"
            helperText="Click columns in the exact order they should be joined (numbered badges show order)."
          />

          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Separator
              </span>
              <input
                type="text"
                value={separator}
                onChange={(event) => {
                  invalidateOperation();
                  setSeparator(event.target.value);
                }}
                placeholder="e.g. space, -, or , "
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800"
              />
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Output column name
              </span>
              <input
                type="text"
                value={outputColumnName}
                onChange={(event) => {
                  invalidateOperation();
                  setOutputColumnName(event.target.value);
                }}
                placeholder="e.g. full_name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipEmptyValues}
                onChange={(event) => {
                  invalidateOperation();
                  setSkipEmptyValues(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Skip empty cells when joining</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceSourceColumns}
                onChange={(event) => {
                  invalidateOperation();
                  setReplaceSourceColumns(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>
                Replace selected source columns (otherwise keep originals)
              </span>
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning || input.isParsing || selectedColumns.length === 0}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {input.isParsing
              ? 'Parsing CSV...'
              : isRunning
                ? 'Merging...'
                : 'Merge Columns'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant="success"
            title={`Merged ${selectedColumns.length} columns into "${outputColumnName.trim()}"`}
            message={`Processed ${activeResult.mergedRowCount} data row(s).`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Merged CSV Preview"
            highlightColumnIndices={[activeResult.outputColumnIndex]}
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `merged-${input.fileName}` : 'merged.csv'
            }
            summaryText={`Output column "${outputColumnName.trim()}" created across ${activeResult.mergedRowCount} row(s).`}
          />
        </div>
      )}
    </div>
  );
}
