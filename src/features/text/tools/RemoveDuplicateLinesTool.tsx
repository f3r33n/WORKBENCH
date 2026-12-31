import { useState } from 'react';
import { CopyMinus } from 'lucide-react';
import type { BlankLineHandling, DeduplicateLinesResult } from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 2: Remove Duplicate Lines

export function RemoveDuplicateLinesTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [keep, setKeep] = useState<'first' | 'last'>('first');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [trimForComparison, setTrimForComparison] = useState(false);
  const [blankLines, setBlankLines] = useState<BlankLineHandling>('preserve-all');

  const [result, setResult] = useState<DeduplicateLinesResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = async () => {
    setIsRunning(true);
    const res = await executeTextAction<DeduplicateLinesResult>({
      type: 'dedupe',
      rawText,
      options: { keep, caseSensitive, trimForComparison, blankLines },
    });
    setIsRunning(false);
    if (res.ok) {
      setResult(res.data);
    }
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isRunning}
        onRawTextChange={(txt, name) => {
          setRawText(txt);
          if (name !== undefined) setFileName(name);
          setResult(null);
        }}
        onClear={() => {
          setRawText('');
          setResult(null);
        }}
        onReset={() => {
          setRawText('');
          setFileName(null);
          setResult(null);
        }}
        monospace
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-800">Deduplication Options</h3>

        <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">Occurrence to keep</span>
            <select
              value={keep}
              onChange={(e) => setKeep(e.target.value as 'first' | 'last')}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
            >
              <option value="first">Keep first occurrence</option>
              <option value="last">Keep last occurrence</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">Blank lines</span>
            <select
              value={blankLines}
              onChange={(e) => setBlankLines(e.target.value as BlankLineHandling)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
            >
              <option value="preserve-all">Preserve all blank lines</option>
              <option value="deduplicate">Keep only one blank line</option>
              <option value="remove-all">Remove all blank lines</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Case sensitive</span>
          </label>

          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={trimForComparison}
              onChange={(e) => setTrimForComparison(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Trim whitespace for comparison only (retained lines keep original spacing)</span>
          </label>
        </div>

        <button
          type="button"
          disabled={isRunning || !rawText}
          onClick={() => void handleRun()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <CopyMinus className="h-3.5 w-3.5" />
          {isRunning ? 'Processing...' : 'Remove Duplicate Lines'}
        </button>
      </section>

      {result && (
        <div className="space-y-3">
          <AlertBanner
            variant={result.removedDuplicateCount > 0 || result.removedBlankCount > 0 ? 'success' : 'info'}
            title={`Removed ${result.removedDuplicateCount} duplicate line${result.removedDuplicateCount === 1 ? '' : 's'}`}
            message={`Original: ${result.originalLineCount} lines → Result: ${result.resultingLineCount} lines${result.removedBlankCount > 0 ? ` (${result.removedBlankCount} blank lines removed)` : ''}.`}
          />

          <CodeOutputPanel
            title="Deduplicated Output"
            subtitle="Original formatting of retained lines preserved"
            code={result.outputText}
            fileName={fileName ? `deduped-${fileName}` : 'deduplicated.txt'}
            mimeType="text/plain;charset=utf-8"
            copyLabel="Copy Text"
            downloadLabel="Download .txt"
            theme="light"
          />
        </div>
      )}
    </div>
  );
}
