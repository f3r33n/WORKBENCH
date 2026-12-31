
import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eraser,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import { transformBase64, type Base64Mode } from '../../../core/dev';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

export function Base64Tool() {
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<Base64Mode>('encode');
  const [urlSafe, setUrlSafe] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyRequestRef = useRef(0);

  const result = useMemo(
    () => transformBase64(rawText, { mode, urlSafe }),
    [rawText, mode, urlSafe],
  );

  const outputText = result.ok ? result.data.outputText : '';
  const hasOutput = rawText !== '' && result.ok && outputText !== '';

  const invalidateCopy = () => {
    copyRequestRef.current += 1;
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!result.ok || !outputText) return;

    const requestId = ++copyRequestRef.current;
    setCopied(false);

    try {
      const success = await copyTextToClipboard(outputText);

      if (requestId === copyRequestRef.current && success) {
        setCopied(true);
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopied(false);
      }
    }
  };

  const handleTextChange = (value: string) => {
    invalidateCopy();
    setRawText(value);
  };

  const handleModeChange = (value: Base64Mode) => {
    if (value === mode) return;

    invalidateCopy();
    setMode(value);
  };

  const handleUrlSafeChange = (value: boolean) => {
    if (value === urlSafe) return;

    invalidateCopy();
    setUrlSafe(value);
  };

  const handleDownload = () => {
    if (!result.ok || !outputText) return;

    const blob = new Blob([outputText], {
      type: 'text/plain;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download =
      mode === 'encode' ? 'encoded-base64.txt' : 'decoded-utf8.txt';

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const handleReset = () => {
    invalidateCopy();
    setRawText('');
    setMode('encode');
    setUrlSafe(false);
  };

  const examples = [
    { label: 'Simple text', value: 'Hello, World!' },
    { label: 'Unicode', value: 'Hello नमस्ते 🚀 café' },
    { label: 'JSON', value: '{"name":"Monday","active":true}' },
  ];

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400">
            <ShieldAlert className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Base64 Encoder / Decoder
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              UTF-8 compatible text conversion.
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

      {/* Security notice */}
      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-900 dark:bg-amber-950/30">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="text-[10px] leading-relaxed text-amber-900 dark:text-amber-200">
          <strong>Not encryption:</strong> Base64 is reversible encoding, not
          a security mechanism. Anyone can decode it.
        </p>
      </div>

      {/* Operation and settings */}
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
                aria-pressed={mode === item}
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

        {/* Base64URL option */}
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
          <input
            type="checkbox"
            checked={urlSafe}
            onChange={(event) => handleUrlSafeChange(event.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />

          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Base64URL format
            </span>
            <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
              Uses <code className="font-bold">-</code> and{' '}
              <code className="font-bold">_</code> instead of{' '}
              <code className="font-bold">+</code> and{' '}
              <code className="font-bold">/</code>, with padding omitted.
            </span>
          </span>
        </label>
      </section>

      {/* Input */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="base64-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {mode === 'encode' ? 'Plain text input' : 'Base64 input'}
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
          id="base64-input"
          value={rawText}
          onChange={(event) => handleTextChange(event.target.value)}
          rows={4}
          spellCheck={false}
          placeholder={
            mode === 'encode'
              ? 'Enter text to encode...\nExample: Hello, World! 🚀'
              : 'Paste your Base64 string here...'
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

      {/* Error */}
      {!result.ok && rawText !== '' && (
        <AlertBanner
          variant="error"
          title="Invalid Base64 input"
          message={result.error}
        />
      )}

      {/* Output */}
      {hasOutput && (
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                {mode === 'encode' ? 'Base64 output' : 'Decoded UTF-8 output'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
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

              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-950"
              >
                <Download className="h-3 w-3" />
                Save
              </button>
            </div>
          </div>

          <div className="space-y-2.5 p-3">
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {outputText}
            </pre>

            {/* Byte statistics */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-400">
                  Input size
                </span>
                <span className="mt-0.5 block text-sm font-extrabold tabular-nums text-slate-800 dark:text-slate-100">
                  {result.data.inputBytes}
                  <span className="ml-1 text-[10px] font-medium text-slate-400">
                    bytes
                  </span>
                </span>
              </div>

              <div className="rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-950/30">
                <span className="block text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  Output size
                </span>
                <span className="mt-0.5 block text-sm font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200">
                  {result.data.outputBytes}
                  <span className="ml-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    bytes
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
