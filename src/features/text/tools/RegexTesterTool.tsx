
import React, { useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type {
  RegexFlags,
  RegexMatchDetail,
  RegexTestResult,
} from '../../../core/text';
import {
  DEFAULT_REGEX_TIMEOUT_MS,
  executeRegexWithTimeout,
} from '../../../workers/regexWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 6: Regex Tester (Worker-Isolated with Timeout Protection, Zero eval)

const DEFAULT_FLAGS: RegexFlags = {
  global: true,
  ignoreCase: false,
  multiline: false,
  dotAll: false,
  unicode: true,
};

function renderHighlightedPreview(
  text: string,
  matches: RegexMatchDetail[],
): React.ReactNode {
  if (matches.length === 0) {
    return text;
  }

  // Cap highlight rendering to first 200 non-empty spans.
  const spans = matches.filter((m) => m.endIndex > m.index).slice(0, 200);

  if (spans.length === 0) {
    return text;
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  spans.forEach((m, idx) => {
    if (m.index < cursor) return;

    if (m.index > cursor) {
      nodes.push(text.slice(cursor, m.index));
    }

    nodes.push(
      <mark
        key={`${m.index}-${idx}`}
        className="rounded bg-amber-200 px-0.5 text-slate-950 font-semibold"
      >
        {text.slice(m.index, m.endIndex)}
      </mark>,
    );

    cursor = m.endIndex;
  });

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes;
}

export function RegexTesterTool() {
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState<RegexFlags>(DEFAULT_FLAGS);
  const [testText, setTestText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [showReplacement, setShowReplacement] = useState(false);
  const [replacementPattern, setReplacementPattern] = useState('');

  const requestSequence = useRef(0);

  const [result, setResult] = useState<RegexTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const invalidateRequest = () => {
    requestSequence.current++;
    setIsRunning(false);
    setResult(null);
    setError(null);
    setTimedOut(false);
  };

  const toggleFlag = (key: keyof RegexFlags) => {
    invalidateRequest();
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTest = async () => {
    if (isRunning) return;

    const requestId = ++requestSequence.current;

    setError(null);
    setTimedOut(false);
    setResult(null);
    setIsRunning(true);

    try {
      const res = await executeRegexWithTimeout(
        {
          pattern,
          flags,
          testText,
          includeReplacement: showReplacement,
          replacementPattern,
        },
        DEFAULT_REGEX_TIMEOUT_MS,
      );

      if (requestSequence.current !== requestId) return;

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
        setTimedOut(res.timedOut);
      }
    } catch {
      if (requestSequence.current !== requestId) return;

      setError(
        'An unexpected error occurred while testing the regular expression.',
      );
      setTimedOut(false);
    } finally {
      if (requestSequence.current === requestId) {
        setIsRunning(false);
      }
    }
  };

  const handleResetAll = () => {
    invalidateRequest();

    setPattern('');
    setFlags(DEFAULT_FLAGS);
    setTestText('');
    setFileName(null);
    setShowReplacement(false);
    setReplacementPattern('');
  };

  const flagEntries: Array<{
    key: keyof RegexFlags;
    code: string;
    label: string;
  }> = [
    { key: 'global', code: 'g', label: 'Global' },
    { key: 'ignoreCase', code: 'i', label: 'Case-insensitive' },
    { key: 'multiline', code: 'm', label: 'Multiline' },
    { key: 'dotAll', code: 's', label: 'Dot-all' },
    { key: 'unicode', code: 'u', label: 'Unicode' },
  ];

  return (
    <div className="space-y-4">
      {/* Pattern & Flags */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">
            Regular Expression
          </h3>

          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Tool
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-emerald-500 focus-within:bg-white">
          <span className="font-mono text-sm font-bold text-slate-400">
            /
          </span>

          <input
            type="text"
            value={pattern}
            onChange={(e) => {
              invalidateRequest();
              setPattern(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleTest();
            }}
            placeholder="e.g. (\\w+)@([\\w.-]+)"
            spellCheck={false}
            className="flex-1 bg-transparent font-mono text-xs text-slate-900 focus:outline-none"
          />

          <span className="font-mono text-xs font-bold text-emerald-700">
            /{flagEntries.filter((f) => flags[f.key]).map((f) => f.code).join('')}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {flagEntries.map((flag) => {
            const active = flags[flag.key];

            return (
              <button
                key={flag.key}
                type="button"
                onClick={() => toggleFlag(flag.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <code className="font-mono font-bold">{flag.code}</code>
                <span>{flag.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2 pt-1 border-t border-slate-100">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showReplacement}
              onChange={(e) => {
                invalidateRequest();
                setShowReplacement(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />

            <span>
              Test replacement pattern (supports $1, $2, $&amp;)
            </span>
          </label>

          {showReplacement && (
            <input
              type="text"
              value={replacementPattern}
              onChange={(e) => {
                invalidateRequest();
                setReplacementPattern(e.target.value);
              }}
              placeholder="Replacement template, e.g. [$1]"
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          )}
        </div>
      </section>

      {/* Test Text Input */}
      <TextInputPanel
        title="Test Text"
        rawText={testText}
        fileName={fileName}
        placeholder="Paste or type text to test your regular expression against..."
        onRawTextChange={(txt, name) => {
          invalidateRequest();
          setTestText(txt);

          if (name !== undefined) {
            setFileName(name);
          }
        }}
        onClear={() => {
          invalidateRequest();
          setTestText('');
        }}
        onReset={() => {
          invalidateRequest();
          setTestText('');
          setFileName(null);
        }}
        compact
        monospace
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          Runs inside a dedicated Web Worker with a 1.5s execution limit to prevent UI freezes.
        </span>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleTest()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          {isRunning ? 'Testing...' : 'Test Regex'}
        </button>
      </div>

      {error && (
        <AlertBanner
          variant={timedOut ? 'warning' : 'error'}
          title={timedOut ? 'Execution Timed Out' : 'Regular Expression Error'}
          message={error}
        />
      )}

      {result && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-800">
                {result.totalMatches} match{result.totalMatches === 1 ? '' : 'es'} found
              </h3>

              {result.truncatedMatches && (
                <span className="text-[11px] text-slate-500">
                  Showing first {result.matches.length} match details
                </span>
              )}
            </div>

            {result.totalMatches === 0 ? (
              <AlertBanner
                variant="info"
                message="No matches found for this pattern and flag combination."
              />
            ) : (
              <>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Highlighted Preview
                  </div>

                  <div className="max-h-[180px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                    {renderHighlightedPreview(testText, result.matches)}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Match Details
                  </div>

                  <div className="max-h-[240px] overflow-y-auto space-y-1.5 pr-1">
                    {result.matches.map((m) => (
                      <div
                        key={m.matchNumber}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-emerald-800">
                            Match #{m.matchNumber}
                          </span>

                          <span className="font-mono text-[11px] text-slate-500">
                            index {m.index}..{m.endIndex} (length {m.matchedText.length})
                          </span>
                        </div>

                        <div className="font-mono text-[11px] text-slate-900 break-all">
                          {m.matchedText === '' ? (
                            <span className="italic text-slate-400">
                              (empty zero-length match)
                            </span>
                          ) : (
                            JSON.stringify(m.matchedText)
                          )}
                        </div>

                        {m.groups.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                            {m.groups.map((grp, gIdx) => (
                              <span
                                key={gIdx}
                                className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-slate-700"
                              >
                                ${gIdx + 1}:{' '}
                                {grp === undefined ? 'undefined' : JSON.stringify(grp)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          {showReplacement && result.replacedText !== undefined && (
            <CodeOutputPanel
              title="Replacement Preview"
              subtitle="Original test text above remains unchanged"
              code={result.replacedText}
              fileName="regex-replaced.txt"
              mimeType="text/plain;charset=utf-8"
              copyLabel="Copy Result"
              downloadLabel="Download .txt"
              theme="light"
              wrapLines
            />
          )}
        </div>
      )}
    </div>
  );
}
