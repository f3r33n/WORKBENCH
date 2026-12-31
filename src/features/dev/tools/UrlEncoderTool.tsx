
import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Eraser,
  Link2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  transformUrlText,
  type UrlCodingMode,
  type UrlCodingScope,
} from '../../../core/dev';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

export function UrlEncoderTool() {
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<UrlCodingMode>('encode');
  const [scope, setScope] = useState<UrlCodingScope>('component');
  const [plusAsSpace, setPlusAsSpace] = useState(false);
  const [copied, setCopied] = useState(false);

  const result = useMemo(
    () => transformUrlText(rawText, { mode, scope, plusAsSpace }),
    [rawText, mode, scope, plusAsSpace],
  );



  const outputText = result.ok ? result.data.outputText : '';
  const hasOutput = rawText.length > 0 && result.ok;

  const handleCopy = async () => {
    if (!result.ok || !result.data.outputText) return;

    const success = await copyTextToClipboard(result.data.outputText);
    if (success) setCopied(true);
  };
  const handleTextChange = (value: string) => {
  setRawText(value);
  setCopied(false);
};

const handleModeChange = (value: UrlCodingMode) => {
  setMode(value);
  setCopied(false);
};

const handleScopeChange = (value: UrlCodingScope) => {
  setScope(value);
  setCopied(false);
};

const handlePlusAsSpaceChange = (value: boolean) => {
  setPlusAsSpace(value);
  setCopied(false);
};
  const handleReset = () => {
    setRawText('');
    setMode('encode');
    setScope('component');
    setPlusAsSpace(false);
    setCopied(false);
  };

  const examples = [
    { label: 'Text', value: 'hello world & welcome!' },
    { label: 'URL', value: 'https://example.com/search?q=hello world' },
    { label: 'Unicode', value: 'café 🚀 — नमस्ते' },
  ];

  return (
    <div className="space-y-3">

      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Link2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              URL Encoder / Decoder
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Convert URL text locally in your browser.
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

      {/* Operation + Scope */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Operation
          </span>

          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['encode', 'decode'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleModeChange(item)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold capitalize transition ${
                  mode === item
                    ? item === 'encode'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>handleScopeChange('component')}
            className={`rounded-lg border px-2.5 py-2 text-left transition ${
              scope === 'component'
                ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            <span className={`block text-xs font-bold ${
              scope === 'component'
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-slate-700 dark:text-slate-200'
            }`}>
              Component
            </span>
            <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">
              encodeURIComponent()
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleScopeChange('full-url')}
            className={`rounded-lg border px-2.5 py-2 text-left transition ${
              scope === 'full-url'
                ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            <span className={`block text-xs font-bold ${
              scope === 'full-url'
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-slate-700 dark:text-slate-200'
            }`}>
              Full URL
            </span>
            <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">
              encodeURI()
            </span>
          </button>
        </div>

        {mode === 'decode' && scope === 'component' && (
          <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={plusAsSpace}
              onChange={(e) => handlePlusAsSpaceChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Treat <code className="font-bold">+</code> as space
            <span className="text-slate-400">(form data)</span>
          </label>
        )}
      </section>

      {/* Input */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="url-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {mode === 'encode' ? 'Input text / URL' : 'Encoded input'}
          </label>

          <div className="flex items-center gap-2">
            <span className="text-[10px] tabular-nums text-slate-400">
              {rawText.length} chars
            </span>
            <button
              type="button"
              onClick={() => handleTextChange('')}
              disabled={!rawText}
              className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400"
            >
              <Eraser className="h-3 w-3" />
              Clear
            </button>
          </div>
        </div>

        <textarea
          id="url-input"
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder={
            mode === 'encode'
              ? 'Enter text or URL...\nExample: hello world & welcome!'
              : 'Paste encoded text...\nExample: hello%20world'
          }
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-600 dark:focus:bg-slate-800 dark:focus:ring-emerald-950"
        />

        {/* Quick Examples */}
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
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-400"
            >
              {example.label}
            </button>
          ))}
        </div>
      </section>

      {/* Error */}
      {!result.ok && rawText !== '' && (
        <AlertBanner
          variant="error"
          title="Decoding error"
          message={result.error}
        />
      )}

      {/* Output */}
      {hasOutput && (
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">

          <div className="flex items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                {mode === 'encode' ? 'Encoded output' : 'Decoded output'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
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
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {outputText}
            </pre>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-500 dark:text-slate-400">
                {result.data.scopeDescription}
              </span>
              <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {rawText.length} → {outputText.length} characters
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Compact guidance */}
      <div className="flex items-start gap-2 rounded-lg bg-slate-100/80 px-3 py-2 dark:bg-slate-800/70">
        <ArrowLeftRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
        <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          <strong className="text-slate-700 dark:text-slate-300">Tip:</strong>{' '}
          Use Component for individual query values. Use Full URL to preserve
          URL delimiters such as /, ?, = and #.
        </p>
      </div>
    </div>
  );
}
