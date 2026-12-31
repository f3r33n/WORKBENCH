
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Play, Search } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { JsonPathResult } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

const RESULTS_PER_PAGE = 50;
const DEFAULT_EXPRESSION = '$.users[*].name';

function getMatchPreview(value: unknown): string {
  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return `Array (${value.length.toLocaleString()} items)`;
  }

  if (typeof value === 'object') {
    return `Object (${Object.keys(value).length.toLocaleString()} properties)`;
  }

  if (typeof value === 'string') {
    const preview = JSON.stringify(value);

    return preview.length > 500
      ? `${preview.slice(0, 500)}…`
      : preview;
  }

  return String(value);
}

export function JsonPathTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [expression, setExpression] = useState(DEFAULT_EXPRESSION);

  const [result, setResult] = useState<JsonPathResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>();
  const [isRunning, setIsRunning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);

  const requestIdRef = useRef(0);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;

      if (toastTimeoutRef.current !== null) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const invalidatePendingRequest = () => {
    requestIdRef.current += 1;
    setIsRunning(false);
  };

  const clearResultState = () => {
    setResult(null);
    setError(null);
    setErrorDetails(undefined);
    setCurrentPage(0);
  };

  const handleQuery = async () => {
    const inputSnapshot = rawText;
    const expressionSnapshot = expression;

    if (!inputSnapshot.trim() || !expressionSnapshot.trim()) {
      return;
    }

    const requestId = ++requestIdRef.current;

    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setCurrentPage(0);
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonPathResult>({
        type: 'jsonPath',
        rawText: inputSnapshot,
        expression: expressionSnapshot,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
        setErrorDetails(res.details);
      }
    } catch {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setError(
        'An unexpected error occurred while running the JSONPath query.',
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      const ok = await copyTextToClipboard(text);

      if (!ok) {
        setToast('Could not copy to clipboard.');
        return;
      }

      setToast(label);

      if (toastTimeoutRef.current !== null) {
        clearTimeout(toastTimeoutRef.current);
      }

      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
        toastTimeoutRef.current = null;
      }, 1600);
    } catch {
      setToast('Could not copy to clipboard.');
    }
  };

  const handleCopyMatch = (match: unknown, label: string) => {
    try {
      const text = JSON.stringify(match, null, 2);

      if (text === undefined) {
        setToast('This value could not be serialized.');
        return;
      }

      void handleCopy(text, label);
    } catch {
      setToast('This result could not be serialized.');
    }
  };

  const handleCopyAll = () => {
    if (!result || result.matches.length === 0) {
      return;
    }

    handleCopyMatch(
      result.matches,
      'Copied all results!',
    );
  };

  const handleClear = () => {
    invalidatePendingRequest();

    setRawText('');
    clearResultState();
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
    setExpression(DEFAULT_EXPRESSION);
  };

  const handleInputChange = (
    txt: string,
    name?: string | null,
  ) => {
    invalidatePendingRequest();

    setRawText(txt);

    if (name !== undefined) {
      setFileName(name);
    }

    clearResultState();
  };

  const handleExpressionChange = (value: string) => {
    invalidatePendingRequest();

    setExpression(value);
    clearResultState();
  };

  const totalPages = result
    ? Math.ceil(result.matches.length / RESULTS_PER_PAGE)
    : 0;

  const pageStart = currentPage * RESULTS_PER_PAGE;
  const pageEnd = Math.min(
    pageStart + RESULTS_PER_PAGE,
    result?.matches.length ?? 0,
  );

  const visibleMatches = result
    ? result.matches.slice(pageStart, pageEnd)
    : [];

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
        compact
      />

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800">
            JSONPath Expression
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Enter a path to extract values from your JSON document.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              value={expression}
              onChange={(e) => handleExpressionChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && rawText.trim()) {
                  e.preventDefault();
                  void handleQuery();
                }
              }}
              placeholder="Example: $.users[*].name"
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isRunning || !rawText.trim() || !expression.trim()}
            onClick={() => void handleQuery()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Running...' : 'Run Query'}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Supported syntax
          </p>

          <div className="grid grid-cols-1 gap-2 text-xs min-[500px]:grid-cols-2">
            {(
              [
                ['$.users[*].name', 'Property selection'],
                ['$.users[*]', 'Wildcard'],
                ['$..name', 'Recursive descent'],
                ['$.users[0]', 'Array index'],
                ['$.users[0:2]', 'Array slice'],
                ['$["profile"]', 'Quoted property'],
                ['$.users[0,1]', 'Array union'],
              ] as const
            ).map(([example, description]) => (
              <button
                key={example}
                type="button"
                onClick={() => handleExpressionChange(example)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-left hover:border-emerald-300 hover:bg-emerald-50"
              >
                <code className="break-all font-mono text-slate-700">
                  {example}
                </code>

                <span className="shrink-0 text-[10px] text-slate-400">
                  {description}
                </span>
              </button>
            ))}
          </div>

          <p className="text-[11px] text-slate-400">
            JavaScript filter expressions are disabled for security.
          </p>
        </div>
      </section>

      {result && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Query Results
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {result.matchCount.toLocaleString()} match
                {result.matchCount === 1 ? '' : 'es'} found
                {result.truncated &&
                  ` (showing first ${result.matches.length.toLocaleString()})`}
              </p>
            </div>

            {result.matches.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Copy className="h-3 w-3" />
                Copy All
              </button>
            )}
          </div>

          {toast && (
            <div className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
              <Check className="h-3 w-3" />
              {toast}
            </div>
          )}

          {result.matches.length === 0 ? (
            <AlertBanner
              variant="info"
              title="No Matches Found"
              message="The expression is valid, but it did not match any values in this JSON document."
            />
          ) : (
            <>
              <div className="space-y-2">
                {visibleMatches.map((match, index) => {
                  const matchNumber = pageStart + index + 1;

                  return (
                    <div
                      key={matchNumber}
                      className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Match {matchNumber}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyMatch(
                              match,
                              `Copied match ${matchNumber}!`,
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </button>
                      </div>

                      <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-slate-700">
                        {getMatchPreview(match)}
                      </pre>
                    </div>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-500">
                    Showing {pageStart + 1}–{pageEnd} of{' '}
                    {result.matches.length.toLocaleString()} stored results
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage === 0}
                      onClick={() =>
                        setCurrentPage((page) => Math.max(0, page - 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3 w-3" />
                      Previous
                    </button>

                    <span className="text-[11px] tabular-nums text-slate-500">
                      {currentPage + 1} / {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={currentPage >= totalPages - 1}
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.min(totalPages - 1, page + 1),
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {result.truncated && (
            <AlertBanner
              variant="info"
              title="Results Limited"
              message={`Only the first ${result.matches.length.toLocaleString()} results are stored. The query matched ${result.matchCount.toLocaleString()} values.`}
            />
          )}
        </section>
      )}
    </div>
  );
}
