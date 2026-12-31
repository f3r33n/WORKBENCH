import React, { useEffect, useRef, useState } from 'react';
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
  MAX_JSON_FILE_BYTES,
  validateJsonFileSize,
} from '../../core/common/fileGuards';
import { AlertBanner } from './AlertBanner';

// Shared JSON Paste / File Upload / Drag-and-Drop Input Panel

interface JsonInputPanelProps {
  title?: string;
  rawText: string;
  fileName?: string | null;
  placeholder?: string;
  error?: string | null;
  errorDetails?: string[];
  isProcessing?: boolean;
  onRawTextChange: (nextText: string, nextFileName?: string | null) => void;
  onClear?: () => void;
  onReset: () => void;
  compact?: boolean;
}

const BYTE_COUNT_DEBOUNCE_MS = 350;

/**
 * Counts UTF-8 bytes without allocating a TextEncoder buffer.
 * Unpaired UTF-16 surrogates are counted as the 3-byte replacement
 * character, matching TextEncoder's UTF-8 behavior.
 */
function countUtf8Bytes(text: string): number {
  let bytes = 0;

  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);

    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const nextCode = text.charCodeAt(i + 1);

      if (nextCode >= 0xdc00 && nextCode <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }

    // Stop as soon as the limit is exceeded. The caller only needs
    // to know whether the document is over the configured limit.
    if (bytes > MAX_JSON_FILE_BYTES) {
      return bytes;
    }
  }

  return bytes;
}

function getSizeError(bytes: number): string {
  return `Input is too large (${formatBytes(bytes)}). The maximum supported JSON input size is ${formatBytes(MAX_JSON_FILE_BYTES)}.`;
}

export function JsonInputPanel({
  title = 'Source JSON Input',
  rawText,
  fileName,
  placeholder = 'Paste JSON here, or drag and drop a .json file...',
  error,
  errorDetails,
  isProcessing = false,
  onRawTextChange,
  onClear,
  onReset,
  compact = false,
}: JsonInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);
  const uploadSequenceRef = useRef(0);
  const isReadingRef = useRef(false);
  const isMountedRef = useRef(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inputSizeError, setInputSizeError] = useState<string | null>(null);

  const [byteCountResult, setByteCountResult] = useState<{
    source: string;
    bytes: number;
  } | null>(null);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      uploadSequenceRef.current += 1;
    };
  }, []);

  // Debounced display count. This avoids repeatedly scanning large input
  // while the user is typing.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const bytes = countUtf8Bytes(rawText);

      setByteCountResult({
        source: rawText,
        bytes,
      });

      setInputSizeError(
        bytes > MAX_JSON_FILE_BYTES ? getSizeError(bytes) : null,
      );
    }, BYTE_COUNT_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [rawText]);

  const invalidatePendingUpload = () => {
    uploadSequenceRef.current += 1;
    isReadingRef.current = false;
    setIsReadingFile(false);
  };

  const handleFile = async (file: File) => {
    if (isReadingRef.current) return;

    setFileError(null);
    setInputSizeError(null);

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (extension !== 'json' && extension !== 'txt') {
      setFileError('Unsupported file type. Please choose a .json or .txt file.');
      return;
    }

    const guard = validateJsonFileSize(file.size);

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

      // Check the decoded text too. File.size is the byte size on disk;
      // this check protects against unexpected decoding differences.
      const contentBytes = countUtf8Bytes(content);

      if (contentBytes > MAX_JSON_FILE_BYTES) {
        setFileError(getSizeError(contentBytes));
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
        `Could not read "${file.name}". Ensure it is a readable UTF-8 JSON or text file.`,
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

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = event.clipboardData.getData('text/plain');

    if (!pastedText) return;

    const textarea = event.currentTarget;
    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;

    // Count the actual resulting text, not old input + pasted text.
    // This correctly handles pasting over a selected section.
    const nextText =
      rawText.slice(0, selectionStart) +
      pastedText +
      rawText.slice(selectionEnd);

    const nextBytes = countUtf8Bytes(nextText);

    if (nextBytes > MAX_JSON_FILE_BYTES) {
      event.preventDefault();
      setFileError(null);
      setInputSizeError(getSizeError(nextBytes));
      return;
    }

    setInputSizeError(null);
    setFileError(null);
  };

  const handleTextChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const nextText = event.currentTarget.value;

    setFileError(null);

    // A UTF-16 code unit always consumes at least one UTF-8 byte.
    // This inexpensive check rejects input that is certainly too large.
    if (nextText.length > MAX_JSON_FILE_BYTES) {
      setInputSizeError(
        `Input exceeds the ${formatBytes(MAX_JSON_FILE_BYTES)} size limit.`,
      );
      return;
    }

    // Large pasted content is checked precisely in handlePaste.
    // For unusually large manually entered text, perform an exact check
    // once the text is large enough that multibyte characters matter.
    if (nextText.length > MAX_JSON_FILE_BYTES / 2) {
      const nextBytes = countUtf8Bytes(nextText);

      if (nextBytes > MAX_JSON_FILE_BYTES) {
        setInputSizeError(getSizeError(nextBytes));
        return;
      }
    }

    setInputSizeError(null);
    onRawTextChange(nextText, null);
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
    invalidatePendingUpload();
    setFileError(null);
    setInputSizeError(null);
    onClear?.();
  };

  const handleReset = () => {
    invalidatePendingUpload();
    setFileError(null);
    setInputSizeError(null);
    onReset();
  };

  const activeError = inputSizeError ?? fileError ?? error ?? null;

  const byteCount =
    byteCountResult?.source === rawText ? byteCountResult.bytes : 0;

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

          {byteCount > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                byteCount > MAX_JSON_FILE_BYTES
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title={`${byteCount.toLocaleString()} UTF-8 bytes`}
            >
              {formatBytes(byteCount)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt,application/json,text/plain"
            className="hidden"
            aria-label="Choose a JSON or text file"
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
            {isReadingFile ? 'Reading...' : 'Upload .json'}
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
          onChange={handleTextChange}
          onPaste={handlePaste}
          placeholder={placeholder}
          rows={compact ? 5 : 6}
          spellCheck={false}
          disabled={isReadingFile}
          aria-label={title}
          aria-invalid={Boolean(activeError)}
          aria-describedby={activeError ? 'json-input-error' : undefined}
          className="w-full resize-y rounded-xl bg-transparent p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none disabled:cursor-wait disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {!rawText && !isReadingFile && (
          <div className="pointer-events-none flex items-center gap-1.5 px-3 pb-2.5 text-[11px] text-slate-400 dark:text-slate-500">
            <FileUp className="h-3.5 w-3.5 shrink-0" />
            <span>
              Supports local .json and .txt files up to{' '}
              {formatBytes(MAX_JSON_FILE_BYTES)}. Original input is never
              modified.
            </span>
          </div>
        )}

        {isDragging && (
          <div className="pointer-events-none flex items-center justify-center gap-2 border-t border-emerald-200 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-300">
            <FileUp className="h-4 w-4" />
            Drop your JSON file here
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
          Processing JSON locally...
        </div>
      )}

      {/* Errors */}
      {activeError && (
        <div id="json-input-error">
          <AlertBanner
            variant="error"
            title="JSON Input Error"
            message={activeError}
            details={errorDetails}
          />
        </div>
      )}
    </section>
  );
}