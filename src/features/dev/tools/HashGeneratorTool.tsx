
import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  Fingerprint,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  generateCryptoHash,
  type HashAlgorithm,
  type HashResult,
} from '../../../core/dev';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

const ALGORITHMS: Array<{
  id: HashAlgorithm;
  bits: number;
  description: string;
}> = [
  { id: 'SHA-256', bits: 256, description: 'Standard' },
  { id: 'SHA-384', bits: 384, description: 'Extended' },
  { id: 'SHA-512', bits: 512, description: 'Maximum' },
];

const HASH_EXAMPLES = [
  { label: 'Hello World', value: 'Hello World' },
  { label: 'Email example', value: 'user@example.com' },
  { label: 'JSON', value: '{"name":"Monday","active":true}' },
];

export function HashGeneratorTool() {
  const [rawText, setRawText] = useState('');
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('SHA-256');
  const [uppercaseHex, setUppercaseHex] = useState(false);
  const [hashResult, setHashResult] = useState<HashResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const requestIdRef = useRef(0);

  const computeDigest = async (
    text: string,
    algo: HashAlgorithm,
  ) => {
    const reqId = ++requestIdRef.current;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await generateCryptoHash(text, algo);

      if (reqId !== requestIdRef.current) return;

      if (res.ok) {
        setHashResult(res.data);
        setErrorMessage(null);
      } else {
        setHashResult(null);
        setErrorMessage(res.error);
      }
    } catch {
      if (reqId !== requestIdRef.current) return;

      setHashResult(null);
      setErrorMessage('Unable to generate the hash. Please try again.');
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  };
  const handleTextChange = (nextText: string) => {
    setRawText(nextText);
    setCopied(false);
    setHashResult(null);

    if (nextText === '') {
       requestIdRef.current += 1;
       setErrorMessage(null);
       setIsLoading(false);
       return;
    }

    void computeDigest(nextText, algorithm);
  };

  const handleAlgorithmChange = (nextAlgo: HashAlgorithm) => {
    if (nextAlgo === algorithm) return;

    setAlgorithm(nextAlgo);
    setCopied(false);
    setHashResult(null);

    if (rawText !== '') {
      void computeDigest(rawText, nextAlgo);
    } else {
      setErrorMessage(null);
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    setRawText('');
    setHashResult(null);
    setErrorMessage(null);
    setCopied(false);
    setIsLoading(false);
  };

  const handleReset = () => {
    requestIdRef.current += 1;
    setRawText('');
    setAlgorithm('SHA-256');
    setUppercaseHex(false);
    setHashResult(null);
    setErrorMessage(null);
    setCopied(false);
    setIsLoading(false);
  };

  const handleExample = (value: string) => {
    handleTextChange(value);
  };

  const handleCopy = async () => {
    if (!displayedDigest) return;

    const ok = await copyTextToClipboard(displayedDigest);

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const displayedDigest = hashResult
    ? uppercaseHex
      ? hashResult.hexUpper
      : hashResult.hexLower
    : '';

  const inputBytes = new TextEncoder().encode(rawText).length;
  const characterCount = Array.from(rawText).length;

  return (
    <div className="space-y-3 text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Fingerprint className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-extrabold">Hash Generator</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Generate SHA cryptographic digests
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Local processing notice */}
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/20">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
          Processed locally using the browser Web Crypto API. No server upload.
        </p>
      </div>

      {/* Algorithm selector */}
      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Hash Algorithm
          </span>
          <span className="text-[10px] text-slate-400">
            SHA family
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {ALGORITHMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleAlgorithmChange(item.id)}
              aria-pressed={algorithm === item.id}
              className={`rounded-xl border p-2 text-left transition ${
                algorithm === item.id
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-500'
              }`}
            >
              <div className="text-xs font-extrabold">
                {item.id}
              </div>
              <div className="mt-0.5 text-[10px] opacity-70">
                {item.bits}-bit · {item.description}
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={uppercaseHex}
              onChange={(e) => {
                setUppercaseHex(e.target.checked);
                setCopied(false);
              }}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Uppercase hexadecimal
          </label>

          <button
            type="button"
            onClick={() => void computeDigest(rawText, algorithm)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            <Fingerprint className="h-3.5 w-3.5" />
            Recompute
          </button>
        </div>
      </section>

      {/* Input */}
      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="hash-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            Input Text
          </label>

          <button
            type="button"
            onClick={handleClear}
            disabled={rawText === ''}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 disabled:opacity-40 dark:text-slate-400"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <textarea
          id="hash-input"
          rows={4}
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Type or paste text to generate its cryptographic hash..."
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
        />

        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{characterCount.toLocaleString()} characters</span>
          <span>{inputBytes.toLocaleString()} UTF-8 bytes</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[10px] font-semibold text-slate-400">
            Try:
          </span>

          {HASH_EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => handleExample(example.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700"
            >
              {example.label}
            </button>
          ))}
        </div>
      </section>

      {/* Error */}
      {errorMessage && (
        <AlertBanner
          variant="error"
          title="Hash Generation Error"
          message={errorMessage}
        />
      )}

      {/* Result */}
      {hashResult && !errorMessage && (
        <section className="space-y-2 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-900/70 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Generated Digest
                </h3>
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                {hashResult.algorithm} · {hashResult.bitLength}-bit
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
            <p className="break-all font-mono text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-300">
              {displayedDigest}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Digest size</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {hashResult.byteLength} bytes
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Hex length</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {displayedDigest.length} chars
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Algorithm</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {hashResult.algorithm.replace('SHA-', '')}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Empty state */}
      {!hashResult && !errorMessage && (
        <div className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center dark:border-slate-700">
          <Fingerprint className="mx-auto h-5 w-5 text-slate-400" />
          <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Your hash will appear here
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            Enter text above to generate a {algorithm} digest.
          </p>
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-slate-400">
        SHA hashes are one-way digests, not encryption. Do not use plain SHA
        hashes for password storage; use a dedicated password hashing
        algorithm such as Argon2id, scrypt, or PBKDF2.
      </p>
    </div>
  );
}
