
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Play } from 'lucide-react';
import { copyTextToClipboard, downloadTextFile } from '../../../core/common/browserIO';
import type { CsvToJsonFormat, CsvToJsonResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 9: CSV to JSON

const JSON_PREVIEW_LIMIT = 20_000;

export function CsvToJsonTool() {
  const input = useCsvInputState();

  const [format, setFormat] = useState<CsvToJsonFormat>('array-of-objects');
  const [indent, setIndent] = useState<0 | 2 | 4>(2);
  const [skipBlankRows, setSkipBlankRows] = useState(true);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: CsvToJsonResult;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const requestIdRef = useRef(0);
  const operationLockRef = useRef(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeResult =
    resultState && resultState.sourceRef === input.parsedTable
      ? resultState.data
      : null;

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
    setCopied(false);

    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleConvert = async () => {
    const table = input.parsedTable;

    if (!table || input.isParsing || operationLockRef.current) return;

    operationLockRef.current = true;
    const requestId = ++requestIdRef.current;
    const options = { format, indent, skipBlankRows };

    setError(null);
    setResultState(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<CsvToJsonResult>({
        type: 'csvToJson',
        table,
        options,
      });

      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResultState({ sourceRef: table, data: res.data });
      } else {
        setError(res.error);
      }
    } catch {
      if (requestId === requestIdRef.current) {
        setError('Conversion failed unexpectedly. Please try again.');
      }
    } finally {
      operationLockRef.current = false;
      setIsRunning(false);
    }
  };

  const handleCopy = async () => {
    if (!activeResult) return;

    setError(null);

    try {
      const ok = await copyTextToClipboard(activeResult.jsonText);

      if (ok) {
        setCopied(true);

        if (copyTimerRef.current) {
          clearTimeout(copyTimerRef.current);
        }

        copyTimerRef.current = setTimeout(() => {
          setCopied(false);
          copyTimerRef.current = null;
        }, 1800);
      } else {
        setError('Could not copy JSON to the clipboard.');
      }
    } catch {
      setError('Could not copy JSON to the clipboard.');
    }
  };

  const handleDownload = () => {
    if (!activeResult) return;

    try {
      const base = input.fileName
        ? input.fileName.replace(/\.[^.]+$/, '')
        : 'converted';

      downloadTextFile(
        activeResult.jsonText,
        `${base}.json`,
        'application/json;charset=utf-8',
      );
    } catch {
      setError('Could not download the JSON file.');
    }
  };

  const previewText = activeResult
    ? activeResult.jsonText.slice(0, JSON_PREVIEW_LIMIT)
    : '';

  const isPreviewTruncated =
    activeResult !== null &&
    activeResult.jsonText.length > JSON_PREVIEW_LIMIT;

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
          input.reset();
        }}
      />

      {input.parsedTable && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800">
            JSON Output Options
          </h3>

          <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Output structure
              </span>
              <select
                value={format}
                onChange={(e) => {
                  invalidateOperation();
                  setFormat(e.target.value as CsvToJsonFormat);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                <option value="array-of-objects">
                  Array of Objects (headers as keys)
                </option>
                <option value="2d-array">
                  2D String Array (rows &amp; header)
                </option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block font-semibold text-slate-700">
                Formatting
              </span>
              <select
                value={indent}
                onChange={(e) => {
                  invalidateOperation();
                  setIndent(Number(e.target.value) as 0 | 2 | 4);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
              >
                <option value={2}>Pretty (2 spaces)</option>
                <option value={4}>Pretty (4 spaces)</option>
                <option value={0}>Minified (compact)</option>
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={skipBlankRows}
              onChange={(e) => {
                invalidateOperation();
                setSkipBlankRows(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Skip blank rows</span>
          </label>

          <div>
            <button
              type="button"
              disabled={isRunning || input.isParsing || !input.parsedTable}
              onClick={() => void handleConvert()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              {isRunning ? 'Converting...' : 'Convert to JSON'}
            </button>
          </div>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800">
                JSON Output ({activeResult.recordCount} record
                {activeResult.recordCount === 1 ? '' : 's'})
              </h3>
              <p className="text-[11px] text-slate-500">
                All CSV values preserved as strings (leading zeros retained).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy JSON
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download .json
              </button>
            </div>
          </div>

          {activeResult.warnings.length > 0 && (
            <AlertBanner
              variant="warning"
              title="Header Normalization Notes"
              message="Headers were safely adjusted for valid JSON keys:"
              details={activeResult.warnings}
            />
          )}

          <pre className="max-h-[300px] overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-emerald-100">
            {previewText}
            {isPreviewTruncated && '\n\n... Preview truncated. Copy or download for the complete JSON output.'}
          </pre>
        </section>
      )}

      {error && !input.parsedTable && (
        <AlertBanner variant="error" message={error} />
      )}
    </div>
  );
}
