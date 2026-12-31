
import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Code2,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  transformHtmlEntities,
  type HtmlEscapeMode,
} from '../../../core/dev';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

export function HtmlEscapeTool() {
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<HtmlEscapeMode>('escape');
  const [copied, setCopied] = useState(false);

  const result = useMemo(
    () => transformHtmlEntities(rawText, mode),
    [rawText, mode],
  );


  const hasInput = rawText !== '';
  const outputText = result.outputText;

  const handleCopy = async () => {
    if (!outputText) return;

    const success = await copyTextToClipboard(outputText);
    if (success) setCopied(true);
  };
    const handleTextChange = (value: string) => {
    setRawText(value);
    setCopied(false);
  };

  const handleModeChange = (value: HtmlEscapeMode) => {
    setMode(value);
    setCopied(false);
  };
  const handleReset = () => {
    setRawText('');
    setMode('escape');
    setCopied(false);
  };

  const examples = [
    {
      label: 'HTML',
      value: `<div class="card">Hello & welcome!</div>`,
    },
    {
      label: 'Quotes',
      value: `Tom & Jerry's "Adventure"`,
    },
    {
      label: 'Entities',
      value: '&lt;h1&gt;Hello &amp; welcome&lt;/h1&gt;',
    },
  ];

  return (
    <div className="space-y-3">

      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Code2 className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              HTML Entity Escaper
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Escape and decode HTML entities.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Safety Notice */}
      <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 dark:border-sky-900 dark:bg-sky-950/30">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
        <p className="text-[10px] leading-relaxed text-sky-900 dark:text-sky-200">
          <strong>Safe text processing:</strong> Output is displayed as plain
          text. HTML is never executed or rendered as live webpage content.
        </p>
      </div>

      {/* Mode Selection */}
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Operation
          </span>

          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {([
              { id: 'escape', label: 'Escape HTML' },
              { id: 'unescape', label: 'Unescape' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  mode === item.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact conversion guide */}
        <div className="grid grid-cols-2 gap-2">
          <div className={`rounded-lg border px-2.5 py-2 ${
            mode === 'escape'
              ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30'
              : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
          }`}>
            <span className="block text-[10px] font-bold text-slate-700 dark:text-slate-200">
              {mode === 'escape' ? 'Text → Entities' : 'Entities → Text'}
            </span>
            <code className="mt-1 block text-[10px] text-emerald-700 dark:text-emerald-400">
              {mode === 'escape' ? '& → &amp;' : '&amp; → &'}
            </code>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800">
            <span className="block text-[10px] font-bold text-slate-700 dark:text-slate-200">
              {mode === 'escape' ? 'Special characters' : 'Decoded characters'}
            </span>
            <code className="mt-1 block text-[10px] text-slate-500 dark:text-slate-400">
              {mode === 'escape' ? '< > " \'' : '< > & " \''}
            </code>
          </div>
        </div>
      </section>

      {/* Input */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="html-escape-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {mode === 'escape' ? 'Raw HTML / Text' : 'HTML Entity Input'}
          </label>

          <div className="flex items-center gap-2">
            <span className="text-[10px] tabular-nums text-slate-400">
              {rawText.length} chars
            </span>

            <button
              type="button"
              onClick={() => handleTextChange('')}
              disabled={!hasInput}
              className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400"
            >
              <Eraser className="h-3 w-3" />
              Clear
            </button>
          </div>
        </div>

        <textarea
          id="html-escape-input"
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder={
            mode === 'escape'
              ? `<div class="card">Tom & Jerry's "Quote"</div>`
              : '&lt;div&gt;Tom &amp; Jerry &copy;&lt;/div&gt;'
          }
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-600 dark:focus:bg-slate-800 dark:focus:ring-emerald-950"
        />

        {/* Examples */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <Sparkles className="h-3 w-3" />
            Examples:
          </span>

          {examples.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => handleTextChange(example.value)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-400"
            >
              {example.label}
            </button>
          ))}
        </div>
      </section>

      {/* Unrecognized Entity Warning */}
      {hasInput && result.unrecognizedEntityCount > 0 && (
        <AlertBanner
          variant="warning"
          title="Some entities were preserved"
          message={`${result.unrecognizedEntityCount} unrecognized or invalid entity token(s) were left unchanged.`}
        />
      )}

      {/* Output */}
      {hasInput && (
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  {mode === 'escape' ? 'Escaped output' : 'Unescaped output'}
                </h3>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  {result.replacementCount} replacement
                  {result.replacementCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!outputText}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5 p-3">
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {outputText}
            </pre>

            {/* Compact statistics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800">
                <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-400">
                  Input
                </span>
                <span className="mt-0.5 block text-sm font-extrabold tabular-nums text-slate-800 dark:text-slate-100">
                  {rawText.length}
                </span>
              </div>

              <div className="rounded-lg bg-emerald-50 px-2.5 py-2 dark:bg-emerald-950/30">
                <span className="block text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  Output
                </span>
                <span className="mt-0.5 block text-sm font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200">
                  {outputText.length}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800">
                <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-400">
                  Changes
                </span>
                <span className="mt-0.5 block text-sm font-extrabold tabular-nums text-slate-800 dark:text-slate-100">
                  {result.replacementCount}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Empty state */}
      {!hasInput && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-4 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <Code2 className="mx-auto h-5 w-5 text-slate-400" />
          <p className="mt-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            Ready to convert
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
            Enter HTML or choose an example to get started.
          </p>
        </div>
      )}
    </div>
  );
}
