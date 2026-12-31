
import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, AlertCircle, Loader2 } from 'lucide-react';
import {
  copyTextToClipboard,
  downloadTextFile,
} from '../../core/common/browserIO';

// Shared Code / Text Output Panel with Copy & Download

interface CodeOutputPanelProps {
  title: string;
  subtitle?: string;
  code: string;
  fileName: string;
  mimeType?: string;
  copyLabel?: string;
  downloadLabel?: string;
  maxHeightClass?: string;
  theme?: 'dark' | 'light' | 'auto';
  wrapLines?: boolean;
  extraAction?: React.ReactNode;
}

type Feedback = {
  code: string;
  type: 'copied' | 'copy-error' | 'download-success' | 'download-error';
} | null;

export function CodeOutputPanel({
  title,
  subtitle,
  code,
  fileName,
  mimeType = 'application/json;charset=utf-8',
  copyLabel = 'Copy',
  downloadLabel = 'Download',
  maxHeightClass = 'max-h-[340px]',
  theme = 'auto',
  wrapLines = false,
  extraAction,
}: CodeOutputPanelProps) {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [copyingCode, setCopyingCode] = useState<string | null>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(false);
  const copyInProgressRef = useRef(false);

  // Clear pending feedback timers when the component unmounts.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  const clearFeedbackTimer = () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const showFeedback = (
    nextFeedback: NonNullable<Feedback>,
    duration = 2200,
  ) => {
    clearFeedbackTimer();
    setFeedback(nextFeedback);

    timeoutRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setFeedback(null);
      }

      timeoutRef.current = null;
    }, duration);
  };

  const currentFeedback =
    feedback?.code === code ? feedback.type : null;

  const isCopying = copyingCode === code;

  const handleCopy = async () => {
    // Prevent multiple simultaneous clipboard operations.
    if (copyInProgressRef.current) return;

    copyInProgressRef.current = true;
    const codeToCopy = code;

    clearFeedbackTimer();
    setFeedback(null);
    setCopyingCode(codeToCopy);

    try {
      const success = await copyTextToClipboard(codeToCopy);

      if (!mountedRef.current) return;

      if (success) {
        showFeedback({
          code: codeToCopy,
          type: 'copied',
        });
      } else {
        showFeedback({
          code: codeToCopy,
          type: 'copy-error',
        });
      }
    } catch {
      if (mountedRef.current) {
        showFeedback({
          code: codeToCopy,
          type: 'copy-error',
        });
      }
    } finally {
      copyInProgressRef.current = false;

      if (mountedRef.current) {
        setCopyingCode(null);
      }
    }
  };

  const handleDownload = () => {
    clearFeedbackTimer();
    setFeedback(null);

    try {
      downloadTextFile(code, fileName, mimeType);

      showFeedback({
        code,
        type: 'download-success',
      });
    } catch {
      showFeedback({
        code,
        type: 'download-error',
      });
    }
  };

  const codeTheme =
    theme === 'light'
      ? 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-600 dark:bg-slate-100 dark:text-slate-900'
      : theme === 'dark'
        ? 'border-slate-700 bg-slate-900 text-emerald-100'
        : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-emerald-100';

  return (
    <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-xs dark:border-emerald-900/60 dark:bg-slate-900">
      {/* Header and Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {title}
          </h3>

          {subtitle && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {extraAction && (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {extraAction}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={isCopying}
            aria-label={
              isCopying
                ? 'Copying output'
                : currentFeedback === 'copied'
                  ? 'Output copied'
                  : copyLabel
            }
            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:px-3"
          >
            {isCopying ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Copying...</span>
              </>
            ) : currentFeedback === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{copyLabel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 sm:px-3.5"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>{downloadLabel}</span>
          </button>
        </div>
      </div>

      {/* Accessible operation feedback */}
      {currentFeedback && (
        <div
          role={currentFeedback.includes('error') ? 'alert' : 'status'}
          aria-live={currentFeedback.includes('error') ? 'assertive' : 'polite'}
          className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-medium ${
            currentFeedback.includes('error')
              ? 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
          }`}
        >
          {currentFeedback.includes('error') ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Check className="h-3.5 w-3.5 shrink-0" />
          )}

          <span>
            {currentFeedback === 'copied' && 'Output copied successfully.'}
            {currentFeedback === 'copy-error' &&
              'Could not copy. Check your browser clipboard permissions and try again.'}
            {currentFeedback === 'download-success' &&
              'Download initiated successfully.'}
            {currentFeedback === 'download-error' &&
              'Download failed. Please try again.'}
          </span>
        </div>
      )}

      {/* Output */}
      <div className="relative">
        <pre
          aria-label={`${title} output`}
          className={`${maxHeightClass} overflow-auto rounded-xl border p-3 font-mono text-[11px] leading-relaxed ${
            wrapLines
              ? 'whitespace-pre-wrap break-words'
              : 'whitespace-pre'
          } ${codeTheme}`}
        >
          {code}
        </pre>
      </div>
    </section>
  );
}
