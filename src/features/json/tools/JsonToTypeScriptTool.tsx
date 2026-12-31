
import { useRef, useState } from 'react';
import { FileCode2 } from 'lucide-react';
import type { JsonToTsResult } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 7: JSON to TypeScript

export function JsonToTypeScriptTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [rootName, setRootName] = useState('Root');
  const [result, setResult] = useState<JsonToTsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>(
    undefined,
  );
  const [isRunning, setIsRunning] = useState(false);

  const requestIdRef = useRef(0);

  const handleGenerate = async () => {
    if (isRunning || !rawText.trim()) {
      return;
    }

    const requestId = ++requestIdRef.current;
    const inputSnapshot = rawText;
    const rootNameSnapshot = rootName;

    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonToTsResult>({
        type: 'toTypeScript',
        rawText: inputSnapshot,
        options: { rootName: rootNameSnapshot },
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (res.ok) {
        setResult(res.data);
      } else {
        setResult(null);
        setError(res.error);
        setErrorDetails(res.details);
      }
    } catch {
      if (requestId === requestIdRef.current) {
        setResult(null);
        setError(
          'TypeScript generation failed unexpectedly. Try again with a smaller JSON input.',
        );
        setErrorDetails(undefined);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    setRawText('');
    setResult(null);
    setError(null);
    setErrorDetails(undefined);
    setIsRunning(false);
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
    setRootName('Root');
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

    setResult(null);
    setError(null);
    setErrorDetails(undefined);
    setIsRunning(false);
  };

  const outputFileName = fileName
    ? `${fileName.replace(/\.json$/i, '')}.types.ts`
    : `${(rootName.trim() || 'Root').toLowerCase()}.types.ts`;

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
        <label className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-700">
            Root type name:
          </span>

          <input
            type="text"
            value={rootName}
            onChange={(event) => {
              setRootName(event.target.value);
              setResult(null);
            }}
            placeholder="Root"
            maxLength={100}
            className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
          />
        </label>

        <button
          type="button"
          disabled={isRunning || !rawText.trim()}
          onClick={() => void handleGenerate()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FileCode2 className="h-3.5 w-3.5" />
          {isRunning ? 'Generating...' : 'Generate TypeScript'}
        </button>
      </section>

      {result && (
        <div className="space-y-3">
          <AlertBanner
            variant="info"
            title="Sample-Based Type Inference"
            message={result.disclaimer}
          />

          <CodeOutputPanel
            title="Generated TypeScript Definitions"
            subtitle={`${result.interfaceCount} interface${result.interfaceCount === 1 ? '' : 's'} generated`}
            code={result.code}
            fileName={outputFileName}
            mimeType="text/typescript;charset=utf-8"
            copyLabel="Copy TypeScript"
            downloadLabel="Download .ts"
          />
        </div>
      )}
    </div>
  );
}
