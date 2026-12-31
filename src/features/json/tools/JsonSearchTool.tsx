
import React, { useRef, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { JsonSearchResult, JsonSearchScopes } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

// Tool 6: JSON Search

function renderHighlightedText(
  text: string,
  query: string,
  caseSensitive: boolean,
): React.ReactNode {
  if (!query) return text;

  const hay = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const idx = hay.indexOf(needle);

  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);

  return (
    <>
      {before}
      <mark className="rounded bg-amber-200 px-0.5 text-slate-900 dark:bg-amber-700 dark:text-amber-50">
        {match}
      </mark>
      {after}
    </>
  );
}

export function JsonSearchTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const [scopes, setScopes] = useState<JsonSearchScopes>({
    keys: true,
    strings: true,
    numbers: true,
    booleans: true,
  });

  const [result, setResult] = useState<JsonSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>(
    undefined,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Prevent an older request from overwriting newer input or search results.
  const searchRequestId = useRef(0);

  const invalidateSearch = () => {
    searchRequestId.current += 1;
    setIsRunning(false);
    setResult(null);
  };

  const handleSearch = async () => {
    if (isRunning || !rawText.trim() || !query.trim()) {
      return;
    }

    const requestId = ++searchRequestId.current;

    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonSearchResult>({
        type: 'search',
        rawText,
        options: {
          query,
          caseSensitive,
          scopes,
        },
      });

      if (searchRequestId.current !== requestId) {
        return;
      }

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
        setErrorDetails(res.details);
      }
    } catch {
      if (searchRequestId.current === requestId) {
        setError('Search failed unexpectedly. Please try again.');
        setErrorDetails(undefined);
      }
    } finally {
      if (searchRequestId.current === requestId) {
        setIsRunning(false);
      }
    }
  };

  const toggleScope = (key: keyof JsonSearchScopes) => {
    invalidateSearch();
    setScopes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      const ok = await copyTextToClipboard(text);

      if (ok) {
        setToast(label);
        setTimeout(() => setToast(null), 1600);
      }
    } catch {
      setToast('Copy failed');
      setTimeout(() => setToast(null), 1600);
    }
  };

  const handleClear = () => {
    invalidateSearch();
    setRawText('');
    setResult(null);
    setError(null);
    setErrorDetails(undefined);
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
    setQuery('');
  };

  return (
    <div className="space-y-4">
      <JsonInputPanel
        rawText={rawText}
        fileName={fileName}
        error={error}
        errorDetails={errorDetails}
        isProcessing={isRunning}
        onRawTextChange={(txt, name) => {
          invalidateSearch();
          setRawText(txt);

          if (name !== undefined) {
            setFileName(name);
          }

          setError(null);
          setErrorDetails(undefined);
        }}
        onClear={handleClear}
        onReset={handleReset}
        compact
      />

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800">
          Search Query &amp; Targets
        </h3>

        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              value={query}
              onChange={(e) => {
                invalidateSearch();
                setQuery(e.target.value);
              }}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  rawText.trim() &&
                  query.trim() &&
                  !isRunning
                ) {
                  void handleSearch();
                }
              }}
              placeholder="Search keys, strings, numbers, or booleans..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isRunning || !rawText.trim() || !query.trim()}
            onClick={() => void handleSearch()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            {isRunning ? 'Searching...' : 'Search JSON'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {(
            [
              ['keys', 'Object Keys'],
              ['strings', 'Strings'],
              ['numbers', 'Numbers'],
              ['booleans', 'Booleans'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700"
            >
              <input
                type="checkbox"
                checked={scopes[key]}
                onChange={() => toggleScope(key)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>{label}</span>
            </label>
          ))}

          <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => {
                invalidateSearch();
                setCaseSensitive(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Case sensitive</span>
          </label>
        </div>
      </section>

      {result && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-800">
              {result.scanLimited
                ? `At least ${result.totalMatches} match${result.totalMatches === 1 ? '' : 'es'} found`
                : `${result.totalMatches} match${result.totalMatches === 1 ? '' : 'es'} found`}

              {result.truncated && !result.scanLimited && (
                <span> (showing first {result.matches.length})</span>
              )}
            </div>

            {toast && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <Check className="h-3 w-3 text-emerald-600" />
                {toast}
              </span>
            )}
          </div>

          {result.scanLimited && (
            <AlertBanner
              variant="info"
              title="Search stopped at its safety limit"
              message="The document was only partially searched. The displayed count is the number of matches found before the limit, not the document's exact total."
            />
          )}

          {result.totalMatches === 0 ? (
            <AlertBanner
              variant="info"
              title="No Matches Found"
              message={
                result.scanLimited
                  ? 'No matches were found before the search safety limit was reached.'
                  : `No ${Object.entries(scopes)
                      .filter(([, enabled]) => enabled)
                      .map(([key]) => key)
                      .join(', ')} matched "${query}".`
              }
            />
          ) : (
            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {result.matches.map((match, idx) => (
                <div
                  key={`${match.path}-${match.target}-${idx}`}
                  className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                        {match.target}
                      </span>

                      <code className="break-all font-mono font-bold text-slate-900">
                        {renderHighlightedText(
                          match.path,
                          query,
                          caseSensitive,
                        )}
                      </code>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(match.path, 'Copied path!')
                        }
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        Copy Path
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            match.rawValueText,
                            match.valueTruncated
                              ? 'Copied limited value!'
                              : 'Copied value!',
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <Copy className="h-3 w-3" />
                        {match.valueTruncated ? 'Limited value' : 'Value'}
                      </button>
                    </div>
                  </div>

                  <div className="break-all font-mono text-[11px] text-slate-700">
                    {renderHighlightedText(
                      match.valuePreview,
                      query,
                      caseSensitive,
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
