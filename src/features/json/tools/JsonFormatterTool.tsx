
import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { JsonFormatResult, JsonIndentation } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 1: JSON Formatter

export function JsonFormatterTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [indentation, setIndentation] = useState<JsonIndentation>('2-spaces');
  const [result, setResult] = useState<JsonFormatResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);

  // Every new operation or input change invalidates previous requests.
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const invalidatePendingRequest = () => {
    requestIdRef.current += 1;
    setIsRunning(false);
  };

  const handleFormat = async (
    nextIndent: JsonIndentation = indentation,
  ) => {
    if (!rawText.trim()) {
      setResult(null);
      setError('JSON input is empty. Paste JSON text or upload a .json file.');
      setErrorDetails(undefined);
      return;
    }

    const requestId = ++requestIdRef.current;
    const inputSnapshot = rawText;

    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonFormatResult>({
        type: 'format',
        rawText: inputSnapshot,
        indentation: nextIndent,
      });

      // Ignore results belonging to outdated inputs or requests.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResult(res.data);
      } else {
        setResult(null);
        setError(res.error);
        setErrorDetails(res.details);
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while formatting JSON.',
      );
      setErrorDetails(undefined);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleClear = () => {
    invalidatePendingRequest();
    setRawText('');
    setResult(null);
    setError(null);
    setErrorDetails(undefined);
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
    setIndentation('2-spaces');
  };

  const handleInputChange = (txt: string, name?: string | null) => {
    invalidatePendingRequest();

    setRawText(txt);

    if (name !== undefined) {
      setFileName(name);
    }

    setResult(null);
    setError(null);
    setErrorDetails(undefined);
  };

  const handleIndentationChange = (value: JsonIndentation) => {
    if (isRunning) return;

    setIndentation(value);

    if (result) {
      void handleFormat(value);
    }
  };

  return (
    <div className="space-y-4">
      <JsonInputPanel
        rawText={rawText}
        fileName={fileName}
        error={error}
        errorDetails={errorDetails}
        isProcessing={isRunning}
        onRawTextChange={handleInputChange}
        onClear={handleClear}
        onReset={handleReset}
      />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-700">
            Indentation:
          </span>

          {(
            [
              ['2-spaces', '2 Spaces'],
              ['4-spaces', '4 Spaces'],
              ['tab', 'Tabs'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={isRunning}
              onClick={() => handleIndentationChange(value)}
              aria-pressed={indentation === value}
              className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                indentation === value
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isRunning || !rawText.trim()}
          onClick={() => void handleFormat()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {isRunning ? 'Formatting...' : 'Format JSON'}
        </button>
      </section>

      {result && (
        <CodeOutputPanel
          title="Formatted JSON"
          subtitle={`${result.lineCount} lines • ${result.characterCount.toLocaleString()} characters • Original values preserved`}
          code={result.formattedText}
          fileName={fileName ? `formatted-${fileName}` : 'formatted.json'}
          copyLabel="Copy JSON"
          downloadLabel="Download .json"
        />
      )}
    </div>
  );
}
