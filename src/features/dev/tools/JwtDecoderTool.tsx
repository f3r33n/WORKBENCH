
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Eraser,
  Fingerprint,
  RotateCcw,
  ShieldAlert,
  FileJson,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import { decodeJwtToken, type JwtExpiryStatus } from '../../../core/dev';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

function getExpiryBadgeStyle(status: JwtExpiryStatus) {
  switch (status) {
    case 'expired':
      return {
        label: 'Expired',
        classes:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300',
      };

    case 'not-yet-valid':
      return {
        label: 'Not Yet Valid',
        classes:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
      };

    case 'active-window':
      return {
        label: 'Within Time Window',
        classes:
          'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
      };

    case 'no-expiry':
      return {
        label: 'No Expiry Claim',
        classes:
          'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
      };
  }
}

function CompactJsonSection({
  title,
  subtitle,
  code,
  copied,
  onCopy,
  defaultOpen = false,
}: {
  title: string;
  subtitle: string;
  code: string;
  copied: boolean;
  onCopy: () => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2 p-3">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          {open ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          )}

          <FileJson className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />

          <span className="min-w-0">
            <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              {title}
            </span>
            <span className="block truncate text-[10px] text-slate-400">
              {subtitle}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCopy}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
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

      {open && (
        <div className="border-t border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-slate-800 dark:text-emerald-200">
            {code}
          </pre>
        </div>
      )}
    </section>
  );
}

export function JwtDecoderTool() {
  const [rawToken, setRawToken] = useState('');
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  const trimmed = rawToken.trim();

  const result = useMemo(
    () => (trimmed === '' ? null : decodeJwtToken(trimmed)),
    [trimmed],
  );

  const handleCopy = async (value: string, item: string) => {
    if (!value) return;

    const ok = await copyTextToClipboard(value);

    if (ok) {
      setCopiedItem(item);
      window.setTimeout(() => {
        setCopiedItem((current) => current === item ? null : current);
      }, 1800);
    }
  };

  const handleClear = () => {
    setRawToken('');
    setCopiedItem(null);
  };

  const handleReset = () => {
    handleClear();
  };

  const data = result?.ok ? result.data : null;

  const claims = data?.claims;

  const expiryStyle = data
    ? getExpiryBadgeStyle(data.expiryStatus)
    : null;

  const standardClaims = claims
    ? [
        { key: 'iss', label: 'Issuer', value: claims.iss },
        { key: 'sub', label: 'Subject', value: claims.sub },
        { key: 'aud', label: 'Audience', value: claims.aud },
        { key: 'jti', label: 'JWT ID', value: claims.jti },
      ]
    : [];

  const timeClaims = claims
    ? [
        { key: 'iat', label: 'Issued At', value: claims.iat },
        { key: 'nbf', label: 'Not Before', value: claims.nbf },
        { key: 'exp', label: 'Expires At', value: claims.exp },
      ]
    : [];

  return (
    <div className="space-y-3 text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Fingerprint className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-extrabold">JWT Decoder</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Inspect JSON Web Tokens locally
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

      {/* Security notice */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 dark:border-amber-900/60 dark:bg-amber-950/20">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
            Decode only — signature not verified
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-amber-800 dark:text-amber-400">
            Token contents are readable by anyone holding the token.
            This tool does not verify authenticity. Avoid pasting
            sensitive production tokens.
          </p>
        </div>
      </div>

      {/* Input */}
      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="jwt-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            JWT Token
          </label>

          <button
            type="button"
            onClick={handleClear}
            disabled={rawToken === ''}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 disabled:opacity-40 dark:text-slate-400"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <textarea
          id="jwt-input"
          rows={4}
          value={rawToken}
          onChange={(e) => {
            setRawToken(e.target.value);
            setCopiedItem(null);
          }}
          placeholder="Paste your JWT token here..."
          spellCheck={false}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
        />

        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{rawToken.length.toLocaleString()} characters</span>
          <span>Local inspection</span>
        </div>
      </section>

      {/* Empty state */}
      {!result && (
        <div className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center dark:border-slate-700">
          <Fingerprint className="mx-auto h-5 w-5 text-slate-400" />
          <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Waiting for a JWT token
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            Paste a three-part JWT to inspect its header and payload.
          </p>
        </div>
      )}

      {/* Decode error */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Unable to Decode JWT"
          message={result.error}
        />
      )}

      {/* Decoded output */}
      {data && expiryStyle && (
        <div className="space-y-3">
          {/* Timing and trust */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-500" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Token Status
                </h3>
              </div>
              <span className={`rounded-full border px-2 py-1 text-[10px] font-bold ${expiryStyle.classes}`}>
                {expiryStyle.label}
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              {data.expiryMessage}
            </p>

            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 dark:border-amber-900/60 dark:bg-amber-950/20">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                Signature authenticity is unknown.
              </span>
            </div>

            {/* Standard claims */}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Standard Claims
              </p>

              <div className="grid grid-cols-2 gap-2">
                {standardClaims.map((claim) => (
                  <div
                    key={claim.key}
                    className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <p className="text-[10px] font-semibold text-slate-400">
                      {claim.label} ({claim.key})
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-700 dark:text-slate-200">
                      {claim.value ?? '—'}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Time claims */}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Time Claims
              </p>

              <div className="space-y-1.5">
                {timeClaims.map((claim) => (
                  <div
                    key={claim.key}
                    className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800"
                  >
                    <span className="shrink-0 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {claim.label} ({claim.key})
                    </span>

                    {claim.value !== undefined  ? (
                      <div className="min-w-0 text-right">
                        <p className="text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                          {claim.value.localFormatted}
                        </p>
                        <p className="break-all font-mono text-[9px] text-slate-400">
                          {claim.value.isoUtc}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400">—</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Header JSON */}
          <CompactJsonSection
            title="Header"
            subtitle="Algorithm and token metadata"
            code={data.headerFormattedJson}
            copied={copiedItem === 'header'}
            onCopy={() => void handleCopy(data.headerFormattedJson, 'header')}
          />

          {/* Payload JSON */}
          <CompactJsonSection
            title="Payload"
            subtitle="Decoded claims — unverified"
            code={data.payloadFormattedJson}
            copied={copiedItem === 'payload'}
            onCopy={() => void handleCopy(data.payloadFormattedJson, 'payload')}
            defaultOpen
          />

          {/* Signature */}
          <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Signature Segment
                </h3>
                <p className="text-[10px] text-slate-400">
                  Raw Base64URL value
                </p>
              </div>

              {data.signatureSegment && (
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(data.signatureSegment, 'signature')
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copiedItem === 'signature' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700 break-all dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {data.signatureSegment || '(empty signature segment)'}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
