
import { useMemo, useRef, useState } from 'react';
import { Check, Copy, FileDiff } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { DiffLineKind, TextDiffResult } from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 1: Line-Based Text Diff

type DiffFilter = 'all' | 'changes-only';

export function TextDiffTool() {
  const [originalText, setOriginalText] = useState('');
  const [originalFile, setOriginalFile] = useState<string | null>(null);
  const [modifiedText, setModifiedText] = useState('');
  const [modifiedFile, setModifiedFile] = useState<string | null>(null);

  const [ignoreEdgeWhitespace, setIgnoreEdgeWhitespace] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [filter, setFilter] = useState<DiffFilter>('all');

  const [result, setResult] = useState<TextDiffResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const requestSequence = useRef(0);

  const invalidateRequest = () => {
    requestSequence.current++;
    setIsRunning(false);
    setResult(null);
    setError(null);
  };

  const handleCompare = async () => {
    if (isRunning || (!originalText && !modifiedText)) {
      return;
    }

    const requestId = ++requestSequence.current;

    const originalSnapshot = originalText;
    const modifiedSnapshot = modifiedText;
    const optionsSnapshot = {
      ignoreEdgeWhitespace,
      caseSensitive,
    };

    setIsRunning(true);
    setResult(null);
    setError(null);

    try {
      const res = await executeTextAction<TextDiffResult>({
        type: 'diff',
        originalText: originalSnapshot,
        modifiedText: modifiedSnapshot,
        options: optionsSnapshot,
      });

      if (requestSequence.current !== requestId) {
        return;
      }

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error || 'The comparison could not be completed.');
      }
    } catch {
      if (requestSequence.current === requestId) {
        setError('An unexpected error occurred while comparing the texts.');
      }
    } finally {
      if (requestSequence.current === requestId) {
        setIsRunning(false);
      }
    }
  };

  const handleCopyDiff = async () => {
    if (!result) return;

    const ok = await copyTextToClipboard(result.unifiedDiffText);

    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const visibleEntries = useMemo(
    () =>
      result?.entries.filter((entry) =>
        filter === 'all' ? true : entry.kind !== 'unchanged',
      ) ?? [],
    [result, filter],
  );

  const displayedEntries = useMemo(
    () => visibleEntries.slice(0, 1000),
    [visibleEntries],
  );

  const getRowStyle = (kind: DiffLineKind): string => {
    switch (kind) {
      case 'added':
        return 'bg-emerald-50 text-emerald-950 border-l-4 border-l-emerald-500';
      case 'removed':
        return 'bg-rose-50 text-rose-950 border-l-4 border-l-rose-500';
      case 'modified':
        return 'bg-amber-50 text-amber-950 border-l-4 border-l-amber-500';
      case 'unchanged':
        return 'bg-white text-slate-600 border-l-4 border-l-transparent';
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 min-[780px]:grid-cols-2 gap-3">
        <TextInputPanel
          title="Original Text"
          rawText={originalText}
          fileName={originalFile}
          placeholder="Paste original text or drop a file..."
          onRawTextChange={(txt, name) => {
            invalidateRequest();
            setOriginalText(txt);
            if (name !== undefined) setOriginalFile(name);
          }}
          onClear={() => {
            invalidateRequest();
            setOriginalText('');
          }}
          onReset={() => {
            invalidateRequest();
            setOriginalText('');
            setOriginalFile(null);
          }}
          compact
          monospace
        />

        <TextInputPanel
          title="Modified Text"
          rawText={modifiedText}
          fileName={modifiedFile}
          placeholder="Paste modified text or drop a file..."
          onRawTextChange={(txt, name) => {
            invalidateRequest();
            setModifiedText(txt);
            if (name !== undefined) setModifiedFile(name);
          }}
          onClear={() => {
            invalidateRequest();
            setModifiedText('');
          }}
          onReset={() => {
            invalidateRequest();
            setModifiedText('');
            setModifiedFile(null);
          }}
          compact
          monospace
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={ignoreEdgeWhitespace}
              onChange={(e) => {
                invalidateRequest();
                setIgnoreEdgeWhitespace(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Ignore leading/trailing whitespace</span>
          </label>

          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={!caseSensitive}
              onChange={(e) => {
                invalidateRequest();
                setCaseSensitive(!e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Case-insensitive comparison</span>
          </label>
        </div>

        <button
          type="button"
          disabled={isRunning || (!originalText && !modifiedText)}
          onClick={() => void handleCompare()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <FileDiff className="h-3.5 w-3.5" />
          {isRunning ? 'Comparing...' : 'Compare Text'}
        </button>
      </section>

      {error && (
        <AlertBanner
          variant="error"
          title="Comparison Failed"
          message={error}
        />
      )}

      {!result && !error && (
        <AlertBanner
          variant="info"
          message="Provide text in Original Text and Modified Text above, then click Compare Text to inspect line-level differences."
        />
      )}

      {result && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Comparison Result
            </h3>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  filter === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Lines ({result.entries.length})
              </button>

              <button
                type="button"
                onClick={() => setFilter('changes-only')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  filter === 'changes-only'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Changes Only (
                {result.addedCount + result.removedCount + result.changedCount})
              </button>

              <button
                type="button"
                onClick={() => void handleCopyDiff()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied Diff
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Diff
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 min-[460px]:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
              <div className="text-[11px] font-medium text-emerald-800">
                Added
              </div>
              <div className="text-base font-extrabold text-emerald-900">
                {result.addedCount}
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
              <div className="text-[11px] font-medium text-rose-800">
                Removed
              </div>
              <div className="text-base font-extrabold text-rose-900">
                {result.removedCount}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <div className="text-[11px] font-medium text-amber-800">
                Modified
              </div>
              <div className="text-base font-extrabold text-amber-900">
                {result.changedCount}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="text-[11px] font-medium text-slate-600">
                Unchanged
              </div>
              <div className="text-base font-extrabold text-slate-800">
                {result.unchangedCount}
              </div>
            </div>
          </div>

          {result.truncatedMatrixFallback && (
            <AlertBanner
              variant="warning"
              message="Large divergent text slice used fast line-sync fallback to protect browser memory."
            />
          )}

          {result.identical ? (
            <AlertBanner
              variant="success"
              message="Both texts match with no line differences."
            />
          ) : (
            <div className="max-h-[360px] overflow-auto rounded-xl border border-slate-200 divide-y divide-slate-100 font-mono text-[11px]">
              {displayedEntries.map((entry, idx) => (
                <div
                  key={idx}
                  className={`px-2.5 py-1.5 ${getRowStyle(entry.kind)}`}
                >
                  {entry.kind === 'modified' ? (
                    <div className="space-y-1">
                      <div className="flex gap-2 text-rose-800">
                        <span className="w-8 shrink-0 text-right opacity-60">
                          L{entry.leftLineNumber}
                        </span>
                        <span className="font-bold">-</span>
                        <span className="whitespace-pre-wrap break-all">
                          {entry.leftText}
                        </span>
                      </div>

                      <div className="flex gap-2 text-emerald-900">
                        <span className="w-8 shrink-0 text-right opacity-60">
                          R{entry.rightLineNumber}
                        </span>
                        <span className="font-bold">+</span>
                        <span className="whitespace-pre-wrap break-all">
                          {entry.rightText}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <span className="w-8 shrink-0 text-right opacity-60">
                        {entry.kind === 'added'
                          ? `R${entry.rightLineNumber}`
                          : `L${entry.leftLineNumber}`}
                      </span>

                      <span className="font-bold">
                        {entry.kind === 'added'
                          ? '+'
                          : entry.kind === 'removed'
                            ? '-'
                            : ' '}
                      </span>

                      <span className="whitespace-pre-wrap break-all">
                        {entry.kind === 'added'
                          ? entry.rightText
                          : entry.leftText}
                      </span>
                    </div>
                  )}
                </div>
              ))}

              {visibleEntries.length > 1000 && (
                <div className="bg-slate-50 px-3 py-2 text-center font-sans text-slate-500">
                  Showing first 1,000 diff entries. Use Copy Diff to inspect
                  the full output.
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
