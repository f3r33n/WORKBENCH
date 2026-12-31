
import { useRef, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { formatBytes } from '../../../core/common/fileGuards';
import type { JsonValidationReport } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 3: JSON Syntax Validator

export function JsonValidatorTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [report, setReport] = useState<JsonValidationReport | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);

  const handleValidate = async () => {
    if (isRunning) return;

    const requestId = ++requestIdRef.current;
    const inputSnapshot = rawText;

    setIsRunning(true);
    setReport(null);

    try {
      const res = await executeJsonAction<JsonValidationReport>({
        type: 'validate',
        rawText: inputSnapshot,
      });

      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setReport(res.data);
      } else {
        setReport({
          status: 'invalid',
          message: res.error || 'JSON validation failed.',
        });
      }
    } catch {
      if (requestId === requestIdRef.current) {
        setReport({
          status: 'invalid',
          message: 'An unexpected error occurred while validating JSON.',
        });
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleInputChange = (
    txt: string,
    name?: string | null,
  ) => {
    requestIdRef.current += 1;
    setRawText(txt);

    if (name !== undefined) {
      setFileName(name);
    }

    setReport(null);
    setIsRunning(false);
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    setRawText('');
    setReport(null);
    setIsRunning(false);
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
  };

  return (
    <div className="space-y-4">
      <JsonInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isRunning}
        onRawTextChange={handleInputChange}
        onClear={handleClear}
        onReset={handleReset}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          Validates strict RFC 8259 JSON syntax (does not auto-modify input or check JSON Schema).
        </span>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleValidate()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {isRunning ? 'Validating...' : 'Validate JSON'}
        </button>
      </div>

      {report?.status === 'empty' && (
        <AlertBanner
          variant="info"
          title="Empty Input"
          message={report.message}
        />
      )}

      {report?.status === 'invalid' && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-2.5 text-xs text-rose-950">
          <div className="flex items-start gap-2.5">
            <XCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />

            <div className="space-y-1">
              <div className="text-sm font-extrabold text-rose-900">
                Invalid JSON Syntax
              </div>

              <div className="font-medium">{report.message}</div>

              {report.errorInfo &&
                report.errorInfo.line !== null &&
                report.errorInfo.column !== null && (
                  <div className="inline-flex items-center gap-2 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-mono text-rose-800 border border-rose-200">
                    Line {report.errorInfo.line}, Column {report.errorInfo.column}
                  </div>
                )}
            </div>
          </div>

          {report.errorInfo && report.errorInfo.hints.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-white/90 p-3 space-y-1">
              <div className="font-bold text-rose-900">
                Troubleshooting Suggestions
              </div>

              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
                {report.errorInfo.hints.map((hint, idx) => (
                  <li key={idx}>{hint}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {report?.status === 'valid' && report.stats && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>{report.message}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="rounded-full bg-white px-2.5 py-0.5 border border-emerald-200">
                Root: {report.stats.rootType}
              </span>

              <span className="rounded-full bg-white px-2.5 py-0.5 border border-emerald-200">
                {formatBytes(report.stats.byteSize)}
              </span>

              <span className="rounded-full bg-white px-2.5 py-0.5 border border-emerald-200">
                {report.stats.lineCount} lines
              </span>
            </div>
          </section>

          {report.previewNotice && (
            <AlertBanner
              variant="info"
              title="Preview Omitted"
              message={report.previewNotice}
            />
          )}

          {report.formattedPreview && (
            <CodeOutputPanel
              title="Formatted Valid Preview"
              subtitle="Original input above remains untouched"
              code={report.formattedPreview}
              fileName={fileName ? `validated-${fileName}` : 'validated.json'}
              copyLabel="Copy Preview"
              downloadLabel="Download .json"
              maxHeightClass="max-h-[280px]"
            />
          )}
        </div>
      )}

      {!report && (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-slate-500">
          <Info className="h-4 w-4 text-slate-400 shrink-0" />

          <span>
            Detects missing commas, trailing commas, unquoted keys, single quotes, mismatched
            brackets, and invalid escape sequences.
          </span>
        </div>
      )}
    </div>
  );
}
