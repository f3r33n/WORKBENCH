
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import {
  getMaxColumnCount,
  type SplitColumnResult,
} from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 7: Split Columns

interface SplitColumnToolProps {
  settings: WorkbenchSettings;
}

export function SplitColumnTool({ settings }: SplitColumnToolProps) {
  const input = useCsvInputState();

  const [columnIndex, setColumnIndex] = useState(0);
  const [delimiterPreset, setDelimiterPreset] = useState(' ');
  const [customDelimiter, setCustomDelimiter] = useState('');
  const [columnNamesText, setColumnNamesText] = useState('');
  const [maxSplitsText, setMaxSplitsText] = useState('');
  const [removeOriginal, setRemoveOriginal] = useState(false);
  const [trimParts, setTrimParts] = useState(true);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: SplitColumnResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);

  const maxCols = input.parsedTable
    ? getMaxColumnCount(input.parsedTable)
    : 0;

  const safeColIndex = columnIndex < maxCols ? columnIndex : 0;

  const effectiveDelimiter =
    delimiterPreset === 'custom' ? customDelimiter : delimiterPreset;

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
      maxCols === 0 ||
      runLockRef.current
    ) {
      return;
    }

    if (effectiveDelimiter.length === 0) {
      setResultState(null);
      setError('Please enter a non-empty delimiter.');
      return;
    }

    const parsedNames = columnNamesText
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name.length > 0);

    const parsedMax =
      maxSplitsText.trim() !== ''
        ? Number(maxSplitsText.trim())
        : undefined;

    if (
      parsedMax !== undefined &&
      (!Number.isSafeInteger(parsedMax) || parsedMax < 2)
    ) {
      setResultState(null);
      setError(
        'Maximum output parts must be a whole number of at least 2 (or leave blank).',
      );
      return;
    }

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    const options = {
      columnIndex: safeColIndex,
      delimiter: effectiveDelimiter,
      newColumnNames: parsedNames,
      maxSplits: parsedMax,
      removeOriginal,
      trimParts,
    };

    setResultState(null);
    setError(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<SplitColumnResult>({
        type: 'splitColumn',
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
            : 'The column split failed unexpectedly. Please try again.',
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
            Split Column Settings
          </h3>

          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Column to split
              </span>
              <select
                value={safeColIndex}
                onChange={(event) => {
                  invalidateOperation();
                  setColumnIndex(Number(event.target.value));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                {Array.from({ length: maxCols }, (_, index) => (
                  <option key={index} value={index}>
                    {input.parsedTable?.headers[index]?.trim() ||
                      `Column ${index + 1}`}{' '}
                    (#{index + 1})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Split delimiter
              </span>
              <select
                value={delimiterPreset}
                onChange={(event) => {
                  invalidateOperation();
                  setDelimiterPreset(event.target.value);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                <option value=" ">Space ( )</option>
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
                <option value="-">Hyphen (-)</option>
                <option value={'\t'}>Tab (\t)</option>
                <option value="custom">Custom delimiter...</option>
              </select>
            </label>
          </div>

          {delimiterPreset === 'custom' && (
            <label className="block space-y-1 text-xs">
              <span className="block font-semibold text-slate-700">
                Custom delimiter
              </span>
              <input
                type="text"
                value={customDelimiter}
                onChange={(event) => {
                  invalidateOperation();
                  setCustomDelimiter(event.target.value);
                }}
                placeholder="e.g. :: or /"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800"
              />
            </label>
          )}

          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                New column names (comma-separated)
              </span>
              <input
                type="text"
                value={columnNamesText}
                onChange={(event) => {
                  invalidateOperation();
                  setColumnNamesText(event.target.value);
                }}
                placeholder="e.g. first_name, last_name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
              />
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Max output parts (optional)
              </span>
              <input
                type="number"
                min={2}
                step={1}
                value={maxSplitsText}
                onChange={(event) => {
                  invalidateOperation();
                  setMaxSplitsText(event.target.value);
                }}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={trimParts}
                onChange={(event) => {
                  invalidateOperation();
                  setTrimParts(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Trim whitespace on split parts</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={removeOriginal}
                onChange={(event) => {
                  invalidateOperation();
                  setRemoveOriginal(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>Replace original column with split columns</span>
            </label>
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
                ? 'Splitting...'
                : 'Split Column'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant="success"
            title={`Created ${activeResult.createdColumnNames.length} column(s): ${activeResult.createdColumnNames.join(', ')}`}
            message={`Split values in ${activeResult.affectedRowCount} row(s).`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Split Columns Preview"
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `split-${input.fileName}` : 'split.csv'
            }
            summaryText={`Added columns: ${activeResult.createdColumnNames.join(', ')}.`}
          />
        </div>
      )}
    </div>
  );
}
