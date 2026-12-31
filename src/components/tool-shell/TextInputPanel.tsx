
import React, { useEffect, useMemo,useDeferredValue, useRef, useState } from 'react';
import {
  Eraser,
  FileUp,
  Loader2,
  RotateCcw,
  Info,
  Upload,
} from 'lucide-react';
import { readFileAsText } from '../../core/common/browserIO';
import {
  formatBytes,
  MAX_TEXT_FILE_BYTES,
  validatePlainTextFileSize,
} from '../../core/common/fileGuards';
import { AlertBanner } from './AlertBanner';

// Shared Plain-Text / Markdown Paste, Upload, and Drag-and-Drop Input Panel

interface TextInputPanelProps {
  title?: string;
  rawText: string;
  fileName?: string | null;
  placeholder?: string;
  error?: string | null;
  isProcessing?: boolean;
  onRawTextChange: (nextText: string, nextFileName?: string | null) => void;
  onClear?: () => void;
  onReset: () => void;
  compact?: boolean;
  monospace?: boolean;
}

const ALLOWED_TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'log',
  'csv',
]);

export function TextInputPanel({
  title = 'Source Text Input',
  rawText,
  fileName,
  placeholder = 'Paste or type text here, or drag and drop a .txt / .md file...',
  error,
  isProcessing = false,
  onRawTextChange,
  onClear,
  onReset,
  compact = false,
  monospace = false,
}: TextInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);
  const uploadSequenceRef = useRef(0);
  const isReadingRef = useRef(false);
  const isMountedRef = useRef(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      uploadSequenceRef.current += 1;
    };
  }, []);

  const handleFile = async (file: File) => {
    if (isReadingRef.current) return;

    setFileError(null);

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (!extension || !ALLOWED_TEXT_EXTENSIONS.has(extension)) {
      setFileError(
        'Unsupported file type. Choose a .txt, .md, .markdown, .log, or .csv file.',
      );
      return;
    }

    const guard = validatePlainTextFileSize(file.size);

    if (!guard.ok) {
      setFileError(guard.error);
      return;
    }

    const currentSequence = ++uploadSequenceRef.current;

    isReadingRef.current = true;
    setIsReadingFile(true);

    try {
      const content = await readFileAsText(file);

      if (
        !isMountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      onRawTextChange(content, file.name);
    } catch {
      if (
        !isMountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      setFileError(
        `Could not read "${file.name}". Ensure it is a readable UTF-8 text file.`,
      );
    } finally {
      if (
        isMountedRef.current &&
        currentSequence === uploadSequenceRef.current
      ) {
        isReadingRef.current = false;
        setIsReadingFile(false);
      }
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    dragCounterRef.current = 0;
    setIsDragging(false);

    if (isReadingRef.current) return;

    const file = event.dataTransfer.files?.[0];

    if (file) {
      void handleFile(file);
    }
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (isReadingRef.current) return;

    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);

    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleClear = () => {
    setFileError(null);
    onClear?.();
  };

  const handleReset = () => {
    setFileError(null);
    onReset();
  };

    // Defer expensive line counting so large text can render first.
  const activeError = fileError ?? error ?? null;
  const deferredRawText = useDeferredValue(rawText);

  const isLineCountPending = deferredRawText !== rawText;

  const lineCount = useMemo(() => {
    if (deferredRawText === '') return 0;

    let count = 1;

    for (let i = 0; i < deferredRawText.length; i++) {
      const char = deferredRawText[i];

      if (char === '\r') {
        count++;

        // Treat CRLF as one line ending.
        if (deferredRawText[i + 1] === '\n') {
          i++;
        }
      } else if (char === '\n') {
        count++;
      }
    }

    return count;
  }, [deferredRawText]);
  const buttonBase =
    'inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
      {/* Header and actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {title}
          </h3>

          {fileName && (
            <span
              className="max-w-[160px] truncate rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
              title={fileName}
            >
              {fileName}
            </span>
          )}

          {rawText.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {rawText.length.toLocaleString()} chars •{' '}
              {isLineCountPending
                ? 'Counting lines...'
                : `${lineCount.toLocaleString()} lines`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.markdown,.log,.csv,text/plain,text/markdown"
            className="hidden"
            aria-label="Choose a text file"
            onChange={(event) => {
              const selectedFile = event.target.files?.[0];

              if (selectedFile) {
                void handleFile(selectedFile);
              }

              // Allows selecting the same file again.
              event.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isReadingFile}
            className={`${buttonBase} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60`}
          >
            {isReadingFile ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isReadingFile ? 'Reading...' : 'Upload .txt/.md'}
          </button>

          {onClear && rawText && (
            <button
              type="button"
              onClick={handleClear}
              disabled={isReadingFile}
              className={`${buttonBase} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700`}
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
          )}

          {(rawText || fileName) && (
            <button
              type="button"
              onClick={handleReset}
              disabled={isReadingFile}
              className={`${buttonBase} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Text input and drop zone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          isDragging
            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
            : 'border-slate-200 bg-slate-50/50 focus-within:border-emerald-400 focus-within:bg-white dark:border-slate-700 dark:bg-slate-950/40 dark:focus-within:bg-slate-900'
        }`}
      >
        <textarea
          value={rawText}
          onChange={(event) => {
            setFileError(null);
            onRawTextChange(event.target.value, null);
          }}
          placeholder={placeholder}
          rows={compact ? 4 : 6}
          spellCheck={false}
          disabled={isReadingFile}
          aria-label={title}
          aria-invalid={Boolean(activeError)}
          aria-describedby={activeError ? 'text-input-error' : undefined}
          className={`w-full resize-y rounded-xl bg-transparent p-3 text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none disabled:cursor-wait disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500 ${
            monospace ? 'font-mono' : 'font-sans leading-relaxed'
          }`}
        />

        {!rawText && !isReadingFile && (
          <div className="pointer-events-none flex items-center gap-1.5 px-3 pb-2.5 text-[11px] text-slate-400 dark:text-slate-500">
            <FileUp className="h-3.5 w-3.5 shrink-0" />
            <span>
              Supports local .txt, .md, .markdown, .log, and .csv files up to{' '}
              {formatBytes(MAX_TEXT_FILE_BYTES)}. Source text is never modified
              automatically.
            </span>
          </div>
        )}

        {isDragging && (
          <div className="pointer-events-none flex items-center justify-center gap-2 border-t border-emerald-200 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-300">
            <FileUp className="h-4 w-4" />
            Drop your text file here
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

      {/* File reading feedback */}
      {isReadingFile && (
        <div
          className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-medium text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Reading file locally...
        </div>
      )}

      {/* Tool processing feedback */}
      {isProcessing && (
        <div
          className="flex items-center gap-2 text-[11px] font-medium text-sky-700 dark:text-sky-300"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Processing text locally...
        </div>
      )}

      {/* Errors */}
      {activeError && (
        <div id="text-input-error">
          <AlertBanner
            variant="error"
            title="Input Error"
            message={activeError}
          />
        </div>
      )}
    </section>
  );
}
