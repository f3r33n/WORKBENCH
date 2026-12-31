
import { useEffect, useRef, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { formatBytes } from '../../../core/common/fileGuards';
import type { JsonMinifyResult } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 2: JSON Minifier

export function JsonMinifierTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<JsonMinifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);

  // Prevent outdated requests from updating the current UI.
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

  const handleMinify = async () => {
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
      const res = await executeJsonAction<JsonMinifyResult>({
        type: 'minify',
        rawText: inputSnapshot,
      });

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
          : 'An unexpected error occurred while minifying JSON.',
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

      <div className="flex justify-end">
        <button
          type="button"
          disabled={isRunning || !rawText.trim()}
          onClick={() => void handleMinify()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Minimize2 className="h-3.5 w-3.5" />
          {isRunning ? 'Minifying...' : 'Minify JSON'}
        </button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Original Size
              </div>
              <div className="mt-0.5 text-sm font-extrabold text-slate-900">
                {formatBytes(result.originalBytes)}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="text-[11px] font-medium text-emerald-700">
                Minified Size
              </div>
              <div className="mt-0.5 text-sm font-extrabold text-emerald-900">
                {formatBytes(result.minifiedBytes)}
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
              <div className="text-[11px] font-medium text-sky-700">
                Size Saved
              </div>
              <div className="mt-0.5 text-sm font-extrabold text-sky-900">
                {result.reductionPercent}% ({formatBytes(result.savedBytes)})
              </div>
            </div>
          </div>

          <CodeOutputPanel
            title="Minified JSON"
            subtitle="String whitespace, ordering, and primitive types preserved"
            code={result.minifiedText}
            fileName={
              fileName
                ? `${fileName.replace(/\.json$/i, '')}.min.json`
                : 'minified.json'
            }
            copyLabel="Copy Minified"
            downloadLabel="Download .min.json"
            maxHeightClass="max-h-[260px]"
          />
        </div>
      )}
    </div>
  );
}
