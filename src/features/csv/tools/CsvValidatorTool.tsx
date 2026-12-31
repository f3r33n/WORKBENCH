
import { useMemo } from 'react';
import {
  AlertTriangle,
  Info,
  ShieldCheck,
} from 'lucide-react';

import { validateCsvTable } from '../../../core/csv';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

const MAX_DISPLAYED_ISSUES = 100;
const MAX_DISPLAYED_VALUE_LENGTH = 500;

type SummaryCardColor = 'slate' | 'amber' | 'sky';

export function CsvValidatorTool() {
  const input = useCsvInputState();

  // Validation only runs again when the parsed table reference changes.
  const result = useMemo(
    () =>
      input.parsedTable
        ? validateCsvTable(input.parsedTable)
        : null,
    [input.parsedTable],
  );

  const displayedIssues = useMemo(
    () => result?.issues.slice(0, MAX_DISPLAYED_ISSUES) ?? [],
    [result],
  );

  const remainingIssues = Math.max(
    0,
    (result?.issues.length ?? 0) - displayedIssues.length,
  );

  return (
    <div className="space-y-4">
      <CsvInputPanel
        title="CSV Input"
        rawText={input.rawText}
        delimiter={input.delimiter}
        hasHeaderRow={input.hasHeaderRow}
        fileName={input.fileName}
        parsedTable={input.parsedTable}
        parseError={input.parseError}
        parseErrorDetails={input.parseErrorDetails}
        isProcessing={input.isParsing}
        onRawTextChange={input.setInputText}
        onDelimiterChange={input.setDelimiter}
        onHasHeaderRowChange={input.setHasHeaderRow}
        onReset={input.reset}
      />

      {input.isParsing && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800"
        >
          Parsing CSV before validation...
        </div>
      )}

      {result && (
        <section className="space-y-3" aria-label="CSV validation results">
          <AlertBanner
            variant={result.isValid ? 'success' : 'warning'}
            title={
              result.isValid
                ? 'No structural or security warnings detected'
                : 'Review recommended'
            }
            message={
              result.isValid
                ? result.infoCount > 0
                  ? `No warnings found. There are ${result.infoCount} informational finding(s) to review.`
                  : 'No validation warnings were found in this CSV.'
                : `Found ${result.warningCount} warning(s). Review the findings below before using this CSV.`
            }
          />

          <div className="grid grid-cols-2 gap-2 min-[600px]:grid-cols-4">
            <SummaryCard
              label="Data Rows"
              value={result.totalRows}
              color="slate"
            />
            <SummaryCard
              label="Columns"
              value={result.totalColumns}
              color="slate"
            />
            <SummaryCard
              label="Warnings"
              value={result.warningCount}
              color="amber"
            />
            <SummaryCard
              label="Information"
              value={result.infoCount}
              color="sky"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Validation Findings
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Structural checks and potentially unsafe spreadsheet values.
                </p>
              </div>

              <span
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                aria-label={`${result.issues.length} total findings`}
              >
                {result.issues.length} total
              </span>
            </div>

            {result.issues.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-8 w-8 text-emerald-600 dark:text-emerald-400"
                />
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  No validation findings
                </p>
                <p className="max-w-sm text-[11px] text-emerald-700 dark:text-emerald-400">
                  The CSV passed all available validation checks.
                </p>
              </div>
            ) : (
              <div
                className="max-h-[480px] space-y-2 overflow-y-auto pr-1"
                aria-label="Validation issue list"
              >
                {displayedIssues.map((issue, index) => (
                  <ValidationFinding
                    key={`${issue.code}-${issue.rowNumber ?? 'na'}-${issue.columnNumber ?? 'na'}-${index}`}
                    issue={issue}
                  />
                ))}

                {remainingIssues > 0 && (
                  <p
                    role="status"
                    className="rounded-lg bg-slate-50 px-3 py-2 text-center text-[11px] text-slate-500 dark:bg-slate-800"
                  >
                    {remainingIssues} additional findings not displayed.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <Info
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500"
            />
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Formula-injection findings are potential risks, not proof of
              malicious content. This validator checks the parsed CSV for
              selected structural and formula-related issues; it does not
              guarantee that a file is completely safe or correct.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

function ValidationFinding({
  issue,
}: {
  issue: {
    code: string;
    severity: string;
    message: string;
    rowNumber?: number;
    columnNumber?: number;
    columnName?: string;
    value?: string;
  };
}) {
  const isWarning = issue.severity === 'warning';

  const displayedValue =
    issue.value !== undefined &&
    issue.value.length > MAX_DISPLAYED_VALUE_LENGTH
      ? `${issue.value.slice(0, MAX_DISPLAYED_VALUE_LENGTH)}…`
      : issue.value;

  return (
    <div
      className={`rounded-xl border p-3 ${
        isWarning
          ? 'border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
          : 'border-sky-200 bg-sky-50/50 dark:border-sky-900/50 dark:bg-sky-950/20'
      }`}
    >
      <div className="flex items-start gap-2">
        {isWarning ? (
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          />
        ) : (
          <Info
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[11px] font-bold ${
                isWarning
                  ? 'text-amber-900 dark:text-amber-300'
                  : 'text-sky-900 dark:text-sky-300'
              }`}
            >
              {issue.code.replace(/-/g, ' ')}
            </span>

            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isWarning
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                  : 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
              }`}
            >
              {issue.severity}
            </span>
          </div>

          <p className="break-words text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {issue.message}
          </p>

          {(issue.rowNumber !== undefined ||
            issue.columnNumber !== undefined ||
            issue.columnName) && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {issue.rowNumber !== undefined &&
                `Reported row: ${issue.rowNumber}`}
              {issue.columnNumber !== undefined &&
                ` • Column: ${issue.columnNumber}`}
              {issue.columnName && ` (${issue.columnName})`}
            </p>
          )}

          {displayedValue !== undefined && (
            <div
              title={
                issue.value !== displayedValue
                  ? issue.value
                  : undefined
              }
              className="mt-1 max-h-24 overflow-y-auto break-all rounded-lg bg-white/70 p-2 font-mono text-[10px] text-slate-700 dark:bg-slate-900/60 dark:text-slate-300"
            >
              {displayedValue}
              {issue.value !== displayedValue && (
                <span className="ml-1 text-slate-400">
                  (truncated)
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: SummaryCardColor;
}) {
  const styles: Record<SummaryCardColor, string> = {
    slate:
      'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
    amber:
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300',
    sky:
      'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300',
  };

  return (
    <div className={`rounded-xl border p-3 ${styles[color]}`}>
      <p className="text-[11px] font-medium opacity-75">{label}</p>
      <p className="mt-1 text-lg font-extrabold tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  );
}
