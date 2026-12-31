
import { useRef, useState } from 'react';
import { AtSign, Check, Copy, Download, Info } from 'lucide-react';
import { copyTextToClipboard, downloadTextFile } from '../../../core/common/browserIO';
import type { ExtractMode, ExtractResult } from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

const MAX_VISIBLE_RESULTS = 200;

// Tool 7: Extract Emails & URLs

export function ExtractEmailsUrlsTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<ExtractMode>('both');
  const [deduplicate, setDeduplicate] = useState(true);
  const [caseInsensitiveEmails, setCaseInsensitiveEmails] = useState(true);

  const [result, setResult] = useState<ExtractResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const requestSequenceRef = useRef(0);

  const invalidateCurrentRequest = () => {
    requestSequenceRef.current++;
    setIsRunning(false);
    setResult(null);
    setError(null);
  };

  const handleExtract = async () => {
    if (rawText.length === 0 || isRunning) return;

    const requestId = ++requestSequenceRef.current;
    const inputSnapshot = rawText;

    const options = {
      mode,
      deduplicate,
      caseInsensitiveEmails,
    };

    setIsRunning(true);
    setResult(null);
    setError(null);
    setCopiedAll(false);

    try {
      const res = await executeTextAction<ExtractResult>({
        type: 'extract',
        rawText: inputSnapshot,
        options,
      });

      if (requestId !== requestSequenceRef.current) return;

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
      }
    } catch {
      if (requestId !== requestSequenceRef.current) return;

      setError('Extraction failed unexpectedly. Please try again.');
    } finally {
      if (requestId === requestSequenceRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleCopyAll = async () => {
    if (!result || result.items.length === 0) return;

    const ok = await copyTextToClipboard(result.outputText);

    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  const handleDownload = () => {
    if (!result || result.items.length === 0) return;

    downloadTextFile(
      result.outputText,
      fileName ? `extracted-${fileName}` : 'extracted-links-emails.txt',
      'text/plain;charset=utf-8',
    );
  };

  const visibleItems = result
    ? result.items.slice(0, MAX_VISIBLE_RESULTS)
    : [];

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isRunning}
        placeholder="Paste text, logs, HTML, or markdown to extract email addresses and HTTP/HTTPS URLs..."
        onRawTextChange={(txt, name) => {
          invalidateCurrentRequest();
          setRawText(txt);
          if (name !== undefined) setFileName(name);
        }}
        onClear={() => {
          invalidateCurrentRequest();
          setRawText('');
        }}
        onReset={() => {
          invalidateCurrentRequest();
          setRawText('');
          setFileName(null);
        }}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-800">
          Extraction Mode &amp; Options
        </h3>

        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              ['both', 'Extract Both'],
              ['emails', 'Email Addresses Only'],
              ['urls', 'HTTP / HTTPS URLs Only'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                invalidateCurrentRequest();
                setMode(val);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === val
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={deduplicate}
              onChange={(e) => {
                invalidateCurrentRequest();
                setDeduplicate(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>Remove duplicate results</span>
          </label>

          {deduplicate && (mode === 'emails' || mode === 'both') && (
            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={caseInsensitiveEmails}
                onChange={(e) => {
                  invalidateCurrentRequest();
                  setCaseInsensitiveEmails(e.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              <span>
                Case-insensitive email deduplication (keeps first original casing)
              </span>
            </label>
          )}
        </div>

        <button
          type="button"
          disabled={isRunning || rawText.length === 0}
          onClick={() => void handleExtract()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <AtSign className="h-3.5 w-3.5" />
          {isRunning ? 'Extracting...' : 'Extract Matches'}
        </button>
      </section>

      {error && (
        <AlertBanner
          variant="error"
          title="Extraction Failed"
          message={error}
        />
      )}

      {result && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {result.items.length} result{result.items.length === 1 ? '' : 's'}
              </h3>

              <p className="text-[11px] text-slate-500">
                Emails: {result.emailCount} • URLs: {result.urlCount}
                {deduplicate &&
                result.totalMatchesBeforeDedupe > result.items.length
                  ? ` (${result.totalMatchesBeforeDedupe - result.items.length} duplicate(s) removed)`
                  : ''}
              </p>
            </div>

            {result.items.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyAll()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied All!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy All
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .txt
                </button>
              </div>
            )}
          </div>

          {result.items.length === 0 ? (
            <AlertBanner
              variant="info"
              title="No Matches Found"
              message="No matching email addresses or HTTP/HTTPS URLs were found in the input."
            />
          ) : (
            <>
              <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                {visibleItems.map((item, idx) => (
                  <div
                    key={`${item.kind}-${item.index}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-emerald-50/50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.kind === 'email'
                            ? 'border-sky-200 bg-sky-50 text-sky-800'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {item.kind}
                      </span>

                      <span className="font-mono text-[11px] text-slate-800 truncate">
                        {item.value}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void copyTextToClipboard(item.value)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>

              {result.items.length > MAX_VISIBLE_RESULTS && (
                <p className="text-[11px] text-slate-500">
                  Showing the first {MAX_VISIBLE_RESULTS} results. All{' '}
                  {result.items.length} results are included in Copy All and
                  Download.
                </p>
              )}
            </>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
            <span>{result.scopeNote}</span>
          </div>
        </section>
      )}
    </div>
  );
}
