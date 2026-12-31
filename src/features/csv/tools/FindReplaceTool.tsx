
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { FindReplaceResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { ColumnSelector } from '../../../components/tool-shell/ColumnSelector';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 5: Find and Replace

interface FindReplaceToolProps {
  settings: WorkbenchSettings;
}

export function FindReplaceTool({ settings }: FindReplaceToolProps) {
  const input = useCsvInputState();

  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [wholeCellOnly, setWholeCellOnly] = useState(false);
  const [includeHeaders, setIncludeHeaders] = useState(false);
  const [applyAll, setApplyAll] = useState(true);
  const [selectedColumns, setSelectedColumns] = useState<number[]>([]);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: FindReplaceResult;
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

    if (!table || runLockRef.current) return;

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture the current settings so this operation uses one consistent snapshot.
    const options = {
      findText,
      replaceText,
      useRegex,
      caseSensitive,
      wholeCellOnly,
      includeHeaders,
      columnIndices: applyAll ? ('all' as const) : [...selectedColumns],
    };

    setError(null);
    setResultState(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<FindReplaceResult>({
        type: 'findReplace',
        table,
        options,
      });

      // Ignore results belonging to an outdated input or configuration.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResultState({ sourceRef: table, data: res.data });
      } else {
        setError(res.error);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Find and replace failed unexpectedly. Please try again.',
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
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            Find & Replace Rules
          </h3>

          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">Find</span>
              <input
                type="text"
                value={findText}
                onChange={(e) => {
                  invalidateOperation();
                  setFindText(e.target.value);
                }}
                placeholder={useRegex ? 'e.g. ^0+(\\d+)' : 'Literal text to find'}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Replace with
              </span>
              <input
                type="text"
                value={replaceText}
                onChange={(e) => {
                  invalidateOperation();
                  setReplaceText(e.target.value);
                }}
                placeholder="Replacement text (empty to delete match)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>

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
              if (all) setSelectedColumns([]);
            }}
          />

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useRegex}
                onChange={(e) => {
                  invalidateOperation();
                  setUseRegex(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Regular expression mode</span>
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
                checked={wholeCellOnly}
                onChange={(e) => {
                  invalidateOperation();
                  setWholeCellOnly(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Match entire cell only</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHeaders}
                onChange={(e) => {
                  invalidateOperation();
                  setIncludeHeaders(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Include headers</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Replacing...' : 'Run Find & Replace'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant={activeResult.replacedCellCount > 0 ? 'success' : 'info'}
            title={`Found ${activeResult.matchCount} match${activeResult.matchCount === 1 ? '' : 'es'}`}
            message={`Updated ${activeResult.replacedCellCount} cell(s) across ${activeResult.affectedRowCount} row(s).`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Updated CSV Preview"
            highlightColumnIndices={applyAll ? [] : selectedColumns}
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `replaced-${input.fileName}` : 'replaced.csv'
            }
            summaryText={`${activeResult.replacedCellCount} cell(s) updated.`}
          />
        </div>
      )}
    </div>
  );
}
