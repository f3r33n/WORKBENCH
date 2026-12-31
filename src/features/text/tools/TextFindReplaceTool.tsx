import { useRef, useState } from 'react';
import { ArrowUpLeft, Eye, Replace, ReplaceAll } from 'lucide-react';
import type { TextFindReplaceResult, TextReplaceScope } from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 8: Plain-Text Find & Replace (Preview First)

export function TextFindReplaceTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [wholeWord, setWholeWord] = useState(false);

  const [lastScope, setLastScope] = useState<TextReplaceScope | null>(null);
  const [result, setResult] = useState<TextFindReplaceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  // Prevent older asynchronous operations from replacing newer results.
  const requestSequence = useRef(0);

  const invalidateResult = () => {
    requestSequence.current += 1;
    setResult(null);
    setLastScope(null);
    setError(null);
    setIsRunning(false);
  };

  const runAction = async (scope: TextReplaceScope) => {
    if (isRunning || !rawText || !findText) return;

    const requestId = ++requestSequence.current;

    setError(null);
    setResult(null);
    setLastScope(null);
    setIsRunning(true);

    try {
      const response = await executeTextAction<TextFindReplaceResult>({
        type: 'findReplace',
        rawText,
        options: {
          findText,
          replaceText,
          useRegex,
          caseSensitive,
          wholeWord,
        },
        scope,
      });

      // Ignore results from outdated requests.
      if (requestSequence.current !== requestId) return;

      if (response.ok) {
        setResult(response.data);
        setLastScope(scope);
      } else {
        setError(response.error);
      }
    } catch {
      if (requestSequence.current === requestId) {
        setError('The operation could not be completed. Please try again.');
      }
    } finally {
      if (requestSequence.current === requestId) {
        setIsRunning(false);
      }
    }
  };

  const applyOutputToSource = () => {
    if (!result || lastScope === 'preview') return;

    invalidateResult();
    setRawText(result.outputText);
  };

  const handleRawTextChange = (
    text: string,
    name?: string | null,
  ) => {
    invalidateResult();
    setRawText(text);

    if (name !== undefined) {
    setFileName(name);
    }
  };

  const handleClear = () => {
    invalidateResult();
    setRawText('');
    setFileName(null);
  };

  const handleReset = () => {
    invalidateResult();
    setRawText('');
    setFileName(null);
    setFindText('');
    setReplaceText('');
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isRunning}
        onRawTextChange={handleRawTextChange}
        onClear={handleClear}
        onReset={handleReset}
      />

      <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800">
          Find &amp; Replace Options
        </h3>

        <div className="grid grid-cols-1 gap-3 text-xs min-[460px]:grid-cols-2">
          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">Find</span>
            <input
              type="text"
              value={findText}
              onChange={(event) => {
                invalidateResult();
                setFindText(event.target.value);
              }}
              placeholder={useRegex ? 'e.g. \\bTODO\\b' : 'Text to find'}
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">
              Replace with
            </span>
            <input
              type="text"
              value={replaceText}
              onChange={(event) => {
                invalidateResult();
                setReplaceText(event.target.value);
              }}
              placeholder="Replacement text (leave empty to remove)"
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={useRegex}
              onChange={(event) => {
                invalidateResult();
                setUseRegex(event.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Regular expression mode</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(event) => {
                invalidateResult();
                setCaseSensitive(event.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Case sensitive</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={wholeWord}
              onChange={(event) => {
                invalidateResult();
                setWholeWord(event.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Whole word only</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isRunning || !rawText || !findText}
            onClick={() => void runAction('preview')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Count Matches
          </button>

          <button
            type="button"
            disabled={isRunning || !rawText || !findText}
            onClick={() => void runAction('replace-first')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Replace className="h-3.5 w-3.5" />
            Replace First
          </button>

          <button
            type="button"
            disabled={isRunning || !rawText || !findText}
            onClick={() => void runAction('replace-all')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ReplaceAll className="h-3.5 w-3.5" />
            Replace All
          </button>
        </div>

        {isRunning && (
          <p className="text-xs text-slate-500" role="status">
            Processing text…
          </p>
        )}

        {error && <AlertBanner variant="error" message={error} />}
      </section>

      {result && lastScope && (
        <div className="space-y-3">
          <AlertBanner
            variant={result.matchCount > 0 ? 'success' : 'info'}
            title={`Found ${result.matchCount} match${result.matchCount === 1 ? '' : 'es'}`}
            message={
              lastScope === 'preview'
                ? 'Source text has not been modified. Choose Replace First or Replace All to preview changes.'
                : `Preview shows ${result.replacedCount} replacement(s). Source input remains unchanged unless you apply this result.`
            }
          />

          {lastScope !== 'preview' && (
            <CodeOutputPanel
              title="Replacement Preview"
              subtitle={`${result.replacedCount} occurrence(s) replaced`}
              code={result.outputText}
              fileName={fileName ? `updated-${fileName}` : 'replaced.txt'}
              mimeType="text/plain;charset=utf-8"
              copyLabel="Copy Result"
              downloadLabel="Download .txt"
              theme="light"
              wrapLines
              extraAction={
                <button
                  type="button"
                  onClick={applyOutputToSource}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                  Apply to Source
                </button>
              }
            />
          )}
        </div>
      )}
    </div>
  );
}