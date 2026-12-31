import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import type {
  SortBlankLineMode,
  SortLinesDirection,
  SortLinesMode,
  SortLinesResult,
} from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 3: Sort Lines

type SortPreset =
  | 'alpha-asc'
  | 'alpha-desc'
  | 'numeric-asc'
  | 'numeric-desc'
  | 'natural-asc'
  | 'natural-desc';

export function SortLinesTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [preset, setPreset] = useState<SortPreset>('alpha-asc');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [trimForComparison, setTrimForComparison] = useState(true);
  const [blankLines, setBlankLines] = useState<SortBlankLineMode>('place-last');

  const [result, setResult] = useState<SortLinesResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const decodePreset = (
    p: SortPreset,
  ): { mode: SortLinesMode; direction: SortLinesDirection } => {
    switch (p) {
      case 'alpha-asc':
        return { mode: 'alphabetical', direction: 'asc' };
      case 'alpha-desc':
        return { mode: 'alphabetical', direction: 'desc' };
      case 'numeric-asc':
        return { mode: 'numeric', direction: 'asc' };
      case 'numeric-desc':
        return { mode: 'numeric', direction: 'desc' };
      case 'natural-asc':
        return { mode: 'natural', direction: 'asc' };
      case 'natural-desc':
        return { mode: 'natural', direction: 'desc' };
    }
  };

  const handleSort = async () => {
    const { mode, direction } = decodePreset(preset);
    setIsRunning(true);
    const res = await executeTextAction<SortLinesResult>({
      type: 'sort',
      rawText,
      options: { mode, direction, caseSensitive, trimForComparison, blankLines },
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
        <h3 className="text-sm font-bold text-slate-800">Sorting Configuration</h3>

        <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">Sort method &amp; direction</span>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as SortPreset)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
            >
              <option value="alpha-asc">Alphabetical (A → Z)</option>
              <option value="alpha-desc">Reverse Alphabetical (Z → A)</option>
              <option value="numeric-asc">Numeric Ascending (0 → 9)</option>
              <option value="numeric-desc">Numeric Descending (9 → 0)</option>
              <option value="natural-asc">Natural Sort Ascending (item2 → item10)</option>
              <option value="natural-desc">Natural Sort Descending (item10 → item2)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block font-semibold text-slate-700">Blank lines handling</span>
            <select
              value={blankLines}
              onChange={(e) => setBlankLines(e.target.value as SortBlankLineMode)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
            >
              <option value="place-last">Preserve blank lines at bottom</option>
              <option value="place-first">Preserve blank lines at top</option>
              <option value="preserve-positions">Keep blank lines in original positions</option>
              <option value="exclude">Exclude (remove) blank lines</option>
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
            <span>Trim whitespace for comparison only</span>
          </label>
        </div>

        <button
          type="button"
          disabled={isRunning || !rawText}
          onClick={() => void handleSort()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <ArrowDownUp className="h-3.5 w-3.5" />
          {isRunning ? 'Sorting...' : 'Sort Lines'}
        </button>
      </section>

      {result && (
        <div className="space-y-3">
          {result.nonNumericCount > 0 && (
            <AlertBanner
              variant="warning"
              title="Non-Numeric Lines Notice"
              message={`${result.nonNumericCount} line(s) could not be parsed as numbers and were placed after valid numeric lines without altering their text.`}
            />
          )}

          <CodeOutputPanel
            title="Sorted Lines"
            subtitle={`Sorted ${result.resultingLineCount} lines (stable sort; original line values preserved)`}
            code={result.outputText}
            fileName={fileName ? `sorted-${fileName}` : 'sorted.txt'}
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
