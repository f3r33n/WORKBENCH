
import React, { useRef, useState } from 'react';
import { Play, RotateCcw,Info, Upload } from 'lucide-react';
import { readFileAsText } from '../../../core/common/browserIO';
import {
  formatBytes,
  MAX_CSV_FILE_BYTES,
  validateCsvFileSize,
} from '../../../core/common/fileGuards';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { JsonToCsvResult, NestedJsonPolicy } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';

// Tool 10: JSON to CSV

interface JsonToCsvToolProps {
  settings: WorkbenchSettings;
}

export function JsonToCsvTool({ settings }: JsonToCsvToolProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Invalidates older conversion results when the input or options change.
  const conversionRequestIdRef = useRef(0);

  // Prevents an older file read from replacing a newer input.
  const fileReadIdRef = useRef(0);

  const [rawJson, setRawJson] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [nestedPolicy, setNestedPolicy] =
    useState<NestedJsonPolicy>('flatten-dot');
  const [delimiter, setDelimiter] = useState<string>(
    settings.defaultExportDelimiter,
  );
  const [isDragging, setIsDragging] = useState(false);

  const [result, setResult] = useState<JsonToCsvResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const invalidateConversion = () => {
    conversionRequestIdRef.current += 1;
    setResult(null);
    setError(null);
  };

  const handleFile = async (file: File) => {
    const fileReadId = ++fileReadIdRef.current;

    invalidateConversion();

    const guard = validateCsvFileSize(file.size);

    if (!guard.ok) {
      setError(guard.error);
      return;
    }

    try {
      const content = await readFileAsText(file);

      if (fileReadId !== fileReadIdRef.current) {
        return;
      }

      setRawJson(content);
      setFileName(file.name);
      setError(null);
    } catch {
      if (fileReadId === fileReadIdRef.current) {
        setError(`Unable to read "${file.name}".`);
      }
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      void handleFile(file);
    }
  };

  const handleInputChange = (value: string) => {
    // Editing the text invalidates pending file reads and conversions.
    fileReadIdRef.current += 1;
    invalidateConversion();

    setRawJson(value);
    setFileName(null);
  };

  const handleNestedPolicyChange = (value: NestedJsonPolicy) => {
    invalidateConversion();
    setNestedPolicy(value);
  };

  const handleDelimiterChange = (value: string) => {
    invalidateConversion();
    setDelimiter(value);
  };

  const handleConvert = async () => {
    if (isRunning || !rawJson.trim()) {
      return;
    }

    // Cheap early check before creating a Blob for byte measurement.
    if (rawJson.length > MAX_CSV_FILE_BYTES) {
      setError(
        `JSON input exceeds the maximum allowed size of ${formatBytes(MAX_CSV_FILE_BYTES)}.`,
      );
      setResult(null);
      return;
    }

    const inputSize = new Blob([rawJson]).size;
    const guard = validateCsvFileSize(inputSize);

    if (!guard.ok) {
      setError(guard.error);
      setResult(null);
      return;
    }

    const requestId = ++conversionRequestIdRef.current;

    // Snapshot the input and options for this conversion.
    const inputSnapshot = rawJson;
    const optionsSnapshot = {
      nestedPolicy,
      delimiter,
    };

    setError(null);
    setResult(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<JsonToCsvResult>({
        type: 'jsonToCsv',
        rawJson: inputSnapshot,
        options: optionsSnapshot,
      });

      // Ignore results belonging to an older input or configuration.
      if (requestId !== conversionRequestIdRef.current) {
        return;
      }

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
      }
    } catch {
      if (requestId === conversionRequestIdRef.current) {
        setError(
          'Conversion failed unexpectedly. Try a smaller JSON file or check the input data.',
        );
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    fileReadIdRef.current += 1;
    invalidateConversion();

    setRawJson('');
    setFileName(null);
    setIsDragging(false);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Source JSON Array
            </h3>

            {fileName && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                {fileName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  void handleFile(file);
                }

                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload JSON
            </button>

            {(rawJson || fileName) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed transition ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/70'
              : 'border-slate-200 bg-slate-50/50 focus-within:border-emerald-400 focus-within:bg-white'
          }`}
        >
          <textarea
            value={rawJson}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={`Paste a JSON array of objects, e.g. [{"id": "001", "name": "Ada"}] (max ${formatBytes(MAX_CSV_FILE_BYTES)})...`}
            rows={5}
            spellCheck={false}
            className="w-full resize-y rounded-xl bg-transparent p-3 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
          />

          {!rawJson && (
            <div className="px-3 pb-2 text-[11px] text-slate-400">
              Supports files up to {formatBytes(MAX_CSV_FILE_BYTES)}
            </div>
          )}
        </div>
              {/* Processing Information */}
      <div className="flex items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2.5 dark:border-orange-800/60 dark:bg-orange-950/30">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400"
          aria-hidden="true"
        />

        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <span className="font-semibold text-orange-700 dark:text-orange-400">
            Processing note:
          </span>{' '}
          Large files or complex operations may temporarily make WORKBENCH
          unresponsive for a few seconds. Please wait and avoid closing or
          refreshing the extension while your data is processing.
        </p>
      </div>
        <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">
              Nested objects / arrays policy
            </span>

            <select
              value={nestedPolicy}
              onChange={(e) =>
                handleNestedPolicyChange(e.target.value as NestedJsonPolicy)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
            >
              <option value="flatten-dot">
                Flatten objects (dot notation) &amp; stringify arrays
              </option>
              <option value="json-stringify">
                Keep top-level keys &amp; serialize nested values as JSON
              </option>
              <option value="reject-nested">
                Reject if any nested object or array exists
              </option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">
              CSV delimiter
            </span>

            <select
              value={delimiter}
              onChange={(e) => handleDelimiterChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
            >
              <option value=",">Comma (,)</option>
              <option value=";">Semicolon (;)</option>
              <option value={'\t'}>Tab (\t)</option>
              <option value="|">Pipe (|)</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          disabled={isRunning || !rawJson.trim()}
          onClick={() => void handleConvert()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          {isRunning ? 'Converting...' : 'Convert to CSV'}
        </button>

        {error && (
          <AlertBanner
            variant="error"
            title="Conversion Error"
            message={error}
          />
        )}
      </section>

      {result && (
        <div className="space-y-3">
          {result.warnings.length > 0 && (
            <AlertBanner
              variant="info"
              title="Nested Data Handling Summary"
              message="Nested values were preserved explicitly:"
              details={result.warnings}
            />
          )}

          <CsvPreviewTable
            table={result.table}
            title="Converted CSV Preview"
          />

          <CsvExportBar
            table={result.table}
            settings={settings}
            defaultFileName={
              fileName
                ? `${fileName.replace(/\.[^.]+$/, '')}.csv`
                : 'from-json.csv'
            }
            summaryText={`Converted ${result.recordCount} JSON record(s) into ${result.table.headers.length} CSV column(s).`}
          />
        </div>
      )}
    </div>
  );
}
