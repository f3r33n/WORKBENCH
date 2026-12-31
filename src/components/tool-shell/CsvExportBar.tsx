
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import type { WorkbenchSettings } from '../../core/common/types';
import {
  copyTextToClipboard,
  downloadTextFile,
} from '../../core/common/browserIO';
import {
  summarizeFormulaInjection,
  serializeCsv,
  type CsvFormulaScanSummary,
  type CsvTable,
} from '../../core/csv';
import { AlertBanner } from './AlertBanner';

// CSV Export Bar

interface CsvExportBarProps {
  table: CsvTable;
  originalTable?: CsvTable | null;
  settings: WorkbenchSettings;
  defaultFileName?: string;
  summaryText?: string;
}

type ExportFeedbackType =
  | 'copied'
  | 'copy-error'
  | 'download-success'
  | 'download-error';

interface ExportSnapshot {
  table: CsvTable;
  delimiter: string;
  lineEnding: '\n' | '\r\n';
  includeBom: boolean;
  sanitizeFormulas: boolean;
}

interface ExportFeedback {
  snapshot: ExportSnapshot;
  type: ExportFeedbackType;
}

interface FormulaScanResult {
  table: CsvTable;
  summary: CsvFormulaScanSummary;
}

const FORMULA_SCAN_DEBOUNCE_MS = 400;

export function CsvExportBar({
  table,
  originalTable,
  settings,
  defaultFileName = 'workbench-export.csv',
  summaryText,
}: CsvExportBarProps) {
  // Export options use local overrides.
  // When an override is null, the latest parent setting is used.
  const [delimiterOverride, setDelimiterOverride] = useState<string | null>(
    null,
  );

  const [lineEndingOverride, setLineEndingOverride] = useState<
    '\n' | '\r\n' | null
  >(null);

  const [includeBomOverride, setIncludeBomOverride] = useState<boolean | null>(
    null,
  );

  const [sanitizeOverride, setSanitizeOverride] = useState<boolean | null>(
    null,
  );

  const [feedback, setFeedback] = useState<ExportFeedback | null>(null);
  const [isCopying, setIsCopying] = useState(false);

  const [formulaScanResult, setFormulaScanResult] =
    useState<FormulaScanResult | null>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(false);
  const copyInProgressRef = useRef(false);

  const exportDelimiter =
    delimiterOverride ??
    table.meta.delimiter ??
    settings.defaultExportDelimiter;

  const lineEnding = lineEndingOverride ?? settings.defaultLineEnding;

  const includeBom =
    includeBomOverride ?? settings.includeUtf8BomOnExport;

  const sanitizeFormulas =
    sanitizeOverride ?? settings.sanitizeFormulasOnExport;

  // Delay formula scanning until table updates settle.
  // Retain only a small preview instead of every finding.
  // Do not scan when the warning setting is disabled.
  useEffect(() => {
    if (!settings.warnOnFormulaInjection) {
      return;
    }

    const timer = setTimeout(() => {
      setFormulaScanResult({
        table,
        summary: summarizeFormulaInjection(table),
      });
    }, FORMULA_SCAN_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [table, settings.warnOnFormulaInjection]);

  // Only display results calculated for the current table.
  // This prevents stale warnings after edits.
  const formulaSummary =
    settings.warnOnFormulaInjection && formulaScanResult?.table === table
      ? formulaScanResult.summary
      : null;

  const rowDelta =
    originalTable != null
      ? table.rows.length - originalTable.rows.length
      : null;

  const snapshot: ExportSnapshot = {
    table,
    delimiter: exportDelimiter,
    lineEnding,
    includeBom,
    sanitizeFormulas,
  };

  const currentFeedback =
    feedback &&
    feedback.snapshot.table === snapshot.table &&
    feedback.snapshot.delimiter === snapshot.delimiter &&
    feedback.snapshot.lineEnding === snapshot.lineEnding &&
    feedback.snapshot.includeBom === snapshot.includeBom &&
    feedback.snapshot.sanitizeFormulas === snapshot.sanitizeFormulas
      ? feedback.type
      : null;

  const buildCsvOutput = () =>
    serializeCsv(table, {
      delimiter: exportDelimiter,
      lineEnding,
      includeBom,
      sanitizeFormulas,
    });

  const clearFeedbackTimer = () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const showFeedback = (
    type: ExportFeedbackType,
    operationSnapshot: ExportSnapshot,
  ) => {
    if (!mountedRef.current) return;

    clearFeedbackTimer();

    setFeedback({
      snapshot: operationSnapshot,
      type,
    });

    timeoutRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setFeedback(null);
      }

      timeoutRef.current = null;
    }, 2500);
  };

  // Clean up pending timers when the component unmounts.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearFeedbackTimer();
    };
  }, []);

  const handleCopy = async () => {
    if (copyInProgressRef.current) return;

    copyInProgressRef.current = true;

    const operationSnapshot = snapshot;

    clearFeedbackTimer();
    setFeedback(null);
    setIsCopying(true);

    try {
      const csv = buildCsvOutput();
      const success = await copyTextToClipboard(csv);

      if (!mountedRef.current) return;

      showFeedback(
        success ? 'copied' : 'copy-error',
        operationSnapshot,
      );
    } catch {
      if (mountedRef.current) {
        showFeedback('copy-error', operationSnapshot);
      }
    } finally {
      copyInProgressRef.current = false;

      if (mountedRef.current) {
        setIsCopying(false);
      }
    }
  };

  const handleDownload = () => {
    const operationSnapshot = snapshot;

    clearFeedbackTimer();
    setFeedback(null);

    try {
      const csv = buildCsvOutput();

      downloadTextFile(
        csv,
        defaultFileName,
        'text/csv;charset=utf-8',
      );

      showFeedback('download-success', operationSnapshot);
    } catch {
      showFeedback('download-error', operationSnapshot);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
      {/* Before / After Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Ready to Export
          </div>

          <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            {summaryText ? (
              <span>{summaryText}</span>
            ) : (
              <span>
                {table.rows.length} rows • {table.headers.length} columns
              </span>
            )}

            {originalTable != null && (
              <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                (Before: {originalTable.rows.length} rows → After:{' '}
                {table.rows.length} rows
                {rowDelta !== null && rowDelta !== 0
                  ? `, ${rowDelta > 0 ? `+${rowDelta}` : rowDelta}`
                  : ''}
                )
              </span>
            )}
          </div>
        </div>

        {/* Export Actions */}
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={isCopying}
            aria-label={
              isCopying
                ? 'Copying CSV'
                : currentFeedback === 'copied'
                  ? 'CSV copied'
                  : 'Copy CSV'
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:px-3"
          >
            {isCopying ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Copying...
              </>
            ) : currentFeedback === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy CSV
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 sm:px-3.5"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Operation Feedback */}
      {currentFeedback && (
        <div
          role={currentFeedback.includes('error') ? 'alert' : 'status'}
          aria-live={
            currentFeedback.includes('error') ? 'assertive' : 'polite'
          }
          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-medium ${
            currentFeedback.includes('error')
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
          }`}
        >
          {currentFeedback.includes('error') ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Check className="h-3.5 w-3.5 shrink-0" />
          )}

          <span>
            {currentFeedback === 'copied' &&
              'CSV copied successfully.'}
            {currentFeedback === 'copy-error' &&
              'Could not copy the CSV. Check clipboard permissions and try again.'}
            {currentFeedback === 'download-success' &&
              'CSV download initiated.'}
            {currentFeedback === 'download-error' &&
              'Could not start the download. Please try again.'}
          </span>
        </div>
      )}

      {/* Formula Injection Warning */}
      {settings.warnOnFormulaInjection &&
        formulaSummary &&
        formulaSummary.totalFindings > 0 && (
          <div className="space-y-2">
            <AlertBanner
              variant="warning"
              title={`Spreadsheet Formula Warning (${formulaSummary.totalFindings} cell${formulaSummary.totalFindings === 1 ? '' : 's'})`}
              message="One or more cells begin with =, +, -, @, Tab, or CR. Spreadsheet apps (Excel, LibreOffice Calc) may execute them as formulas if opened directly. Your data has NOT been altered."
              details={formulaSummary.findings.map(
                (finding) =>
                  `Row ${finding.rowNumber} (${finding.columnName}): "${finding.value.slice(0, 40)}${finding.value.length > 40 ? '...' : ''}"`,
              )}
            />

            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-amber-950 dark:border-amber-900/60 dark:bg-slate-800 dark:text-amber-200">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />

              <input
                type="checkbox"
                checked={sanitizeFormulas}
                onChange={(event) =>
                  setSanitizeOverride(event.target.checked)
                }
                className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-amber-400 text-emerald-600 accent-emerald-600 focus:ring-emerald-500"
              />

              <span>
                Prefix formula-like cells with &apos; on export (opt-in
                spreadsheet protection)
              </span>
            </label>
          </div>
        )}

      {/* Export Formatting Options */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-emerald-200/70 pt-3 text-[11px] text-slate-600 dark:text-slate-300">
        <label className="inline-flex max-w-full items-center gap-1.5">
          <span className="shrink-0">Output delimiter:</span>

          <select
            value={exportDelimiter}
            onChange={(event) =>
              setDelimiterOverride(event.target.value)
            }
            className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (\t)</option>
            <option value="|">Pipe (|)</option>
          </select>
        </label>

        <label className="inline-flex max-w-full items-center gap-1.5">
          <span className="shrink-0">Line endings:</span>

          <select
            value={lineEnding}
            onChange={(event) =>
              setLineEndingOverride(
                event.target.value as '\n' | '\r\n',
              )
            }
            className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value={'\n'}>LF (\n)</option>
            <option value={'\r\n'}>CRLF (\r\n)</option>
          </select>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={includeBom}
            onChange={(event) =>
              setIncludeBomOverride(event.target.checked)
            }
            className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 dark:border-slate-600"
          />
          <span>Include UTF-8 BOM</span>
        </label>
      </div>
    </section>
  );
}
