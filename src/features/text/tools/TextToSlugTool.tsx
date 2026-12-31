import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { SlugCasing, SlugResult } from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Text Tool 9: Text to URL Slug Generator

const EMPTY_RESULT: SlugResult = {
  slug: '',
  characterCount: 0,
  segmentCount: 0,
};

export function TextToSlugTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [casing, setCasing] = useState<SlugCasing>('lower');
  const [result, setResult] = useState<SlugResult>(EMPTY_RESULT);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const requestSequence = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
  const requestId = ++requestSequence.current;
  let cancelled = false;

  if (rawText.length === 0) {
    return;
  }

  const timer = setTimeout(() => {
    void calculateSlug();
  }, 150);

  async function calculateSlug() {
    if (cancelled) return;

    setIsCalculating(true);
    setError(null);

    try {
      const response = await executeTextAction<SlugResult>({
        type: 'slug',
        rawText,
        options: { casing },
      });

      if (cancelled || requestSequence.current !== requestId) return;

      if (response.ok) {
        setResult(response.data);
      } else {
        setResult(EMPTY_RESULT);
        setError(response.error);
      }
    } catch {
      if (!cancelled && requestSequence.current === requestId) {
        setResult(EMPTY_RESULT);
        setError('Could not generate the slug. Please try again.');
      }
    } finally {
      if (!cancelled && requestSequence.current === requestId) {
        setIsCalculating(false);
      }
    }
  }

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [rawText, casing]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) {
        clearTimeout(copyTimer.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!result.slug || isCalculating) return;

    const ok = await copyTextToClipboard(result.slug);

    if (ok) {
      setCopied(true);

      if (copyTimer.current !== null) {
        clearTimeout(copyTimer.current);
      }

      copyTimer.current = setTimeout(() => {
        setCopied(false);
        copyTimer.current = null;
      }, 1600);
    }
  };

  const handleRawTextChange = (
  text: string,
  name?: string | null,
) => {
  setRawText(text);

  if (name !== undefined) {
    setFileName(name);
  }

  setCopied(false);

  if (text.length === 0) {
    setResult(EMPTY_RESULT);
    setIsCalculating(false);
    setError(null);
  }
};

  const handleClear = () => {
    setRawText('');
    setFileName(null);
    setResult(EMPTY_RESULT);
    setError(null);
    setCopied(false);
  };

  const handleReset = () => {
    handleClear();
    setCasing('lower');
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isCalculating}
        onRawTextChange={handleRawTextChange}
        onClear={handleClear}
        onReset={handleReset}
        placeholder="Paste a title, heading, or text to convert into a clean URL slug..."
      />

      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <span className="text-xs font-bold text-slate-700">
          Slug Casing
        </span>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
          {(
            [
              { id: 'lower', label: 'lowercase-slug' },
              { id: 'upper', label: 'UPPERCASE-SLUG' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setCasing(option.id)}
              className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                casing === option.id
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <AlertBanner variant="error" message={error} />
      )}

      {isCalculating ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
          Generating slug…
        </div>
      ) : rawText.length === 0 ? (
        <AlertBanner
          variant="info"
          message="Enter or paste text above to generate a URL-friendly hyphenated slug."
        />
      ) : result.slug === '' ? (
        !error && (
          <AlertBanner
            variant="warning"
            message="Input contains only punctuation or symbols with no letters or numbers remaining for a slug."
          />
        )
      ) : (
        <section className="space-y-2.5 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800">
                Generated Slug
              </h3>

              <p className="text-[11px] text-slate-500">
                {result.characterCount} character
                {result.characterCount === 1 ? '' : 's'} •{' '}
                {result.segmentCount} word segment
                {result.segmentCount === 1 ? '' : 's'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!result.slug}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Slug
                </>
              )}
            </button>
          </div>

          <div className="break-all rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-100">
            {result.slug}
          </div>
        </section>
      )}
    </div>
  );
}