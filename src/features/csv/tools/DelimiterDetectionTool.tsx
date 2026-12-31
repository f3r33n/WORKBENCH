
import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Upload,Info } from 'lucide-react';
import { readFileAsText } from '../../../core/common/browserIO';
import { validateCsvFileSize } from '../../../core/common/fileGuards';
import type { WorkbenchSettings } from '../../../core/common/types';
import type { DelimiterDetectionResult } from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';

// Tool 12: Delimiter Detection

interface DelimiterDetectionToolProps {
  settings: WorkbenchSettings;
}

const DETECTION_DEBOUNCE_MS = 250;

export function DelimiterDetectionTool({ settings }: DelimiterDetectionToolProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileReadIdRef = useRef(0);

  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [overrideDelimiter, setOverrideDelimiter] = useState<string>('auto');
  const [isDragging, setIsDragging] = useState(false);
  const [inputRevision, setInputRevision] = useState(0);

  const [detectState, setDetectState] = useState<{
    revision: number;
    result: DelimiterDetectionResult | null;
    error: string | null;
  } | null>(null);

  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (rawText.trim().length === 0) {
      return () => {
        cancelled = true;
      };
    }

    timeoutId = setTimeout(() => {
      void (async () => {
        try {
          const res = await executeCsvAction<DelimiterDetectionResult>({
            type: 'detectDelimiter',
            rawText,
            overrideDelimiter,
          });

          if (cancelled) return;

          if (res.ok) {
            setDetectState({
              revision: inputRevision,
              result: res.data,
              error: null,
            });
          } else {
            setDetectState({
              revision: inputRevision,
              result: null,
              error: res.error,
            });
          }
        } catch {
          if (!cancelled) {
            setDetectState({
              revision: inputRevision,
              result: null,
              error: 'Delimiter detection failed unexpectedly. Please try again.',
            });
          }
        }
      })();
    }, DETECTION_DEBOUNCE_MS);

    return () => {
      cancelled = true;

      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    };
  }, [rawText, overrideDelimiter, inputRevision]);

  const matched = detectState?.revision === inputRevision;
  const result = matched ? detectState.result : null;
  const error = fileError ?? (matched ? detectState.error : null);

  const handleFile = async (file: File) => {
    const requestId = ++fileReadIdRef.current;

    setFileError(null);

    const guard = validateCsvFileSize(file.size);

    if (!guard.ok) {
      setFileError(guard.error);
      return;
    }

    try {
      const content = await readFileAsText(file);

      if (requestId !== fileReadIdRef.current) return;

      setRawText(content);
      setFileName(file.name);
      setOverrideDelimiter('auto');
      setInputRevision((revision) => revision + 1);
    } catch {
      if (requestId === fileReadIdRef.current) {
        setFileError(`Could not read "${file.name}".`);
      }
    }
  };

  const handleRawTextChange = (value: string) => {
    fileReadIdRef.current += 1;

    setFileError(null);
    setRawText(value);
    setFileName(null);
    setInputRevision((revision) => revision + 1);
  };

  const handleOverrideChange = (value: string) => {
    setOverrideDelimiter(value);
    setInputRevision((revision) => revision + 1);
  };

  const handleReset = () => {
    fileReadIdRef.current += 1;

    setRawText('');
    setFileName(null);
    setOverrideDelimiter('auto');
    setFileError(null);
    setInputRevision((revision) => revision + 1);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Inspect CSV Delimiter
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
              accept=".csv,.tsv,.txt,text/csv,text/plain"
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
              Upload File
            </button>

            {(rawText || fileName) && (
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
            value={rawText}
            onChange={(e) => handleRawTextChange(e.target.value)}
            placeholder="Paste raw CSV/TSV/PSV data or drop a file to inspect delimiter candidates..."
            rows={4}
            spellCheck={false}
            className="w-full resize-y rounded-xl bg-transparent p-3 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
          />
        </div>
                {!rawText && (
          <div className="px-3 pb-2.5 text-[11px] text-slate-400">
            Supports CSV, TSV, PSV, quoted fields, multiline records, and files
            up to 25.00 MB.
          </div>
        )}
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
        {error && <AlertBanner variant="error" message={error} />}
      </section>

      {result && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-800">
                  Active Delimiter:{' '}
                  <span className="text-emerald-700">{result.label}</span>
                </div>

                <div className="text-[11px] text-slate-500">
                  Detection confidence:{' '}
                  <strong className="capitalize">{result.confidence}</strong>
                  {overrideDelimiter !== 'auto' && ' (manual override active)'}
                </div>
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <span>Override:</span>

                <select
                  value={overrideDelimiter}
                  onChange={(e) => handleOverrideChange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
                >
                  <option value="auto">Auto-detected</option>
                  <option value=",">Comma (,)</option>
                  <option value=";">Semicolon (;)</option>
                  <option value={'\t'}>Tab (\t)</option>
                  <option value="|">Pipe (|)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 min-[460px]:grid-cols-4 gap-2 text-xs">
              {result.candidates.map((cand) => {
                const isActive = cand.delimiter === result.detectedDelimiter;

                return (
                  <button
                    key={cand.delimiter}
                    type="button"
                    onClick={() => handleOverrideChange(cand.delimiter)}
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <div className="font-bold">{cand.label}</div>

                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {cand.columnsDetected} cols • {cand.consistentRows}/{cand.totalRows} rows
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <CsvPreviewTable
            table={result.previewTable}
            title={`Parsed Preview (${result.label})`}
          />

          <CsvExportBar
            table={result.previewTable}
            settings={settings}
            defaultFileName={fileName ? `normalized-${fileName}` : 'normalized.csv'}
            summaryText={`Parsed using ${result.label}.`}
          />
        </div>
      )}
    </div>
  );
}
