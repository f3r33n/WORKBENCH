
import React, { useRef, useState } from 'react';
import { FileUp, Loader2,Info, RotateCcw, Upload } from 'lucide-react';
import {
  formatBytes,
  MAX_CSV_FILE_BYTES,
  validateCsvFileSize,
} from '../../core/common/fileGuards';
import { readFileAsText } from '../../core/common/browserIO';
import type { CsvTable } from '../../core/csv';
import { AlertBanner } from './AlertBanner';

// Shared CSV Paste / File Upload / Drag-and-Drop Input Panel

interface CsvInputPanelProps {
  title?: string;
  rawText: string;
  delimiter: string;
  hasHeaderRow: boolean;
  fileName?: string | null;
  parsedTable?: CsvTable | null;
  parseError?: string | null;
  parseErrorDetails?: string[];
  isProcessing?: boolean;
  onRawTextChange: (nextText: string, nextFileName?: string | null) => void;
  onDelimiterChange: (nextDelimiter: string) => void;
  onHasHeaderRowChange: (hasHeader: boolean) => void;
  onReset: () => void;
  compact?: boolean;
}

const DELIMITER_OPTIONS = [
  { value: 'auto', label: 'Auto-detect' },
  { value: ',', label: 'Comma (,)' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '\t', label: 'Tab (\\t)' },
  { value: '|', label: 'Pipe (|)' },
];


const SUPPORTED_EXTENSIONS = ['csv', 'tsv', 'txt'];

function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');

  if (lastDot < 0) return '';

  return fileName.slice(lastDot + 1).toLowerCase();
}

export function CsvInputPanel({
  title = 'Source CSV Input',
  rawText,
  delimiter,
  hasHeaderRow,
  fileName,
  parsedTable,
  parseError,
  parseErrorDetails,
  isProcessing = false,
  onRawTextChange,
  onDelimiterChange,
  onHasHeaderRowChange,
  onReset,
  compact = false,
}: CsvInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const uploadSequenceRef = useRef(0);
  const mountedRef = useRef(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const isBusy = isProcessing || isReadingFile;
  const activeError = fileError ?? parseError ?? null;

  const validateFile = (file: File): string | null => {
    const extension = getFileExtension(file.name);

    if (!SUPPORTED_EXTENSIONS.includes(extension)) {
      return 'Unsupported file type. Please select a .csv, .tsv, or .txt file.';
    }

    const sizeGuard = validateCsvFileSize(file.size);

    if (!sizeGuard.ok) {
      return sizeGuard.error;
    }

    return null;
  };

  const handleFile = async (file: File) => {
    if (isBusy) return;

    const validationError = validateFile(file);

    setFileError(validationError);

    if (validationError) return;

    const currentSequence = ++uploadSequenceRef.current;

    setIsReadingFile(true);

    try {
      const content = await readFileAsText(file);

      // Ignore outdated or unmounted upload results.
      if (
        !mountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      if (content.length === 0) {
        // Empty files are valid inputs. The parser can report their state.
        onRawTextChange(content, file.name);
      } else {
        onRawTextChange(content, file.name);
      }

      setFileError(null);
    } catch {
      if (
        !mountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      setFileError(
        `Could not read "${file.name}". Ensure it is a readable text or CSV file.`,
      );
    } finally {
      if (
        mountedRef.current &&
        currentSequence === uploadSequenceRef.current
      ) {
        setIsReadingFile(false);
      }
    }
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (isBusy) return;

    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isBusy) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);

    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    dragDepthRef.current = 0;
    setIsDragging(false);

    if (isBusy) return;

    const file = event.dataTransfer.files?.[0];

    if (!file) return;

    void handleFile(file);
  };

  const handleReset = () => {
    if (isBusy) return;

    uploadSequenceRef.current += 1;
    dragDepthRef.current = 0;

    setFileError(null);
    setIsDragging(false);
    setIsReadingFile(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    onReset();
  };

  const handleTextChange = (nextText: string) => {
    if (isBusy) return;

    setFileError(null);
    onRawTextChange(nextText, null);
  };

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {title}
          </h3>

          {fileName && (
            <span
              title={fileName}
              className="max-w-[180px] truncate rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              {fileName}
            </span>
          )}

          {parsedTable && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {parsedTable.rows.length} rows • {parsedTable.headers.length} cols
            </span>
          )}
        </div>

        {/* File Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            className="hidden"
            disabled={isBusy}
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                void handleFile(file);
              }

              // Allows selecting the same file again.
              event.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
          >
            {isReadingFile ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isReadingFile ? 'Reading...' : 'Upload File'}
          </button>

          {(rawText || fileName) && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Drag-and-Drop + Paste Area */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed transition-colors ${
          isDragging
            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
            : 'border-slate-200 bg-slate-50/50 focus-within:border-emerald-400 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800/50 dark:focus-within:bg-slate-800'
        } ${isBusy ? 'cursor-wait opacity-70' : ''}`}
      >
        <textarea
          value={rawText}
          onChange={(event) => handleTextChange(event.target.value)}
          placeholder="Paste CSV content here, or drag and drop a .csv / .tsv file..."
          rows={compact ? 4 : 5}
          spellCheck={false}
          disabled={isBusy}
          aria-label="CSV input content"
          aria-describedby="csv-input-help"
          className="w-full resize-y rounded-xl bg-transparent p-3 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none disabled:cursor-wait dark:text-slate-200 dark:placeholder:text-slate-500"
        />

        {!rawText && !isReadingFile && (
          <div
            id="csv-input-help"
            className="pointer-events-none flex items-center gap-1.5 px-3 pb-2.5 text-[11px] text-slate-400 dark:text-slate-500"
          >
            <FileUp className="h-3.5 w-3.5 shrink-0" />
            <span>
              Supports quoted commas, multiline fields, UTF-8 BOM, and files
              up to {formatBytes(MAX_CSV_FILE_BYTES)}.
            </span>
          </div>
        )}

        {isDragging && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-emerald-50/90 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300">
            Drop your CSV file here
          </div>
        )}

        {isReadingFile && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-white/80 text-xs font-semibold text-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Reading file...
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
      {/* Parse Controls */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <label className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
          <span>Delimiter:</span>

          <select
            value={delimiter}
            disabled={isBusy}
            onChange={(event) => onDelimiterChange(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {DELIMITER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={hasHeaderRow}
            disabled={isBusy}
            onChange={(event) =>
              onHasHeaderRowChange(event.target.checked)
            }
            className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed"
          />
          <span>First row is header</span>
        </label>

        {parsedTable && delimiter === 'auto' && (
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            Detected: {parsedTable.meta.delimiterLabel}
          </span>
        )}

        {isProcessing && (
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-600 dark:text-sky-400"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="h-3 w-3 animate-spin" />
            Processing dataset...
          </span>
        )}
      </div>

      {/* File and Parsing Errors */}
      {activeError && (
        <AlertBanner
          variant="error"
          title={fileError ? 'File Upload Error' : 'Could not parse CSV'}
          message={activeError}
          details={fileError ? undefined : parseErrorDetails}
        />
      )}

      {/* Parser Warnings */}
      {!activeError &&
        parsedTable &&
        parsedTable.meta.parseWarnings.length > 0 && (
          <AlertBanner
            variant="warning"
            title="CSV Integrity Notice"
            message="Your input was parsed safely with the following notes:"
            details={parsedTable.meta.parseWarnings}
          />
        )}
    </section>
  );
}
