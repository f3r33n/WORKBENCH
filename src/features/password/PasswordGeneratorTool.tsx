
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { type AppRoute } from '../../app/navigation';
import { copyTextToClipboard } from '../../core/common/browserIO';
import {
  generateSecurePassword,
  PASSWORD_DEFAULT_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type GeneratedPasswordResult,
  type PasswordOptions,
  type PasswordStrengthLevel,
} from '../../core/password';
import { AlertBanner } from '../../components/tool-shell/AlertBanner';

interface PasswordGeneratorToolProps {
  onNavigate: (route: AppRoute) => void;
}

const DEFAULT_OPTIONS: PasswordOptions = {
  length: PASSWORD_DEFAULT_LENGTH,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
};

const LENGTH_PRESETS = [12, 16, 20, 24, 32, 48];

const CHARACTER_SETS = [
  {
    key: 'uppercase',
    label: 'Uppercase',
    sample: 'A–Z',
  },
  {
    key: 'lowercase',
    label: 'Lowercase',
    sample: 'a–z',
  },
  {
    key: 'numbers',
    label: 'Numbers',
    sample: '0–9',
  },
  {
    key: 'symbols',
    label: 'Symbols',
    sample: '!@#$%',
  },
] as const;

function getStrengthStyles(level: PasswordStrengthLevel) {
  switch (level) {
    case 'weak':
      return {
        color: 'text-rose-600 dark:text-rose-400',
        bar: 'bg-rose-500',
        segments: 1,
        description: 'Consider using more characters or character types.',
      };
    case 'fair':
      return {
        color: 'text-amber-600 dark:text-amber-400',
        bar: 'bg-amber-500',
        segments: 2,
        description: 'Increasing the length can improve protection.',
      };
    case 'good':
      return {
        color: 'text-sky-600 dark:text-sky-400',
        bar: 'bg-sky-500',
        segments: 3,
        description: 'A good estimate. Additional length can help.',
      };
    case 'strong':
      return {
        color: 'text-emerald-600 dark:text-emerald-400',
        bar: 'bg-emerald-500',
        segments: 4,
        description: 'Strong estimated entropy for this password.',
      };
  }
}

function clampLength(value: number): number {
  return Math.min(
    PASSWORD_MAX_LENGTH,
    Math.max(PASSWORD_MIN_LENGTH, value),
  );
}

export function PasswordGeneratorTool({
  onNavigate,
}: PasswordGeneratorToolProps) {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_OPTIONS);
  const [lengthInput, setLengthInput] = useState(
    String(PASSWORD_DEFAULT_LENGTH),
  );

  const [generated, setGenerated] = useState<GeneratedPasswordResult | null>(
    () => {
      const initial = generateSecurePassword(DEFAULT_OPTIONS);
      return initial.ok ? initial.data : null;
    },
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [masked, setMasked] = useState(true);
  const [copied, setCopied] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setCopyError(null);
  };

  useEffect(() => {
    return () => {
      copyRequestRef.current += 1;

      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const runGeneration = (nextOptions: PasswordOptions) => {
    clearCopyFeedback();
    setMasked(true);

    const result = generateSecurePassword(nextOptions);

    if (result.ok) {
      setGenerated(result.data);
      setErrorMessage(null);
    } else {
      setGenerated(null);
      setErrorMessage(result.error);
    }
  };

  const updateLength = (raw: string) => {
    setLengthInput(raw);

    if (raw.trim() === '') return;

    const parsed = Number(raw);

    if (
      !Number.isInteger(parsed) ||
      parsed < PASSWORD_MIN_LENGTH ||
      parsed > PASSWORD_MAX_LENGTH
    ) {
      return;
    }

    const nextOptions = {
      ...options,
      length: parsed,
    };

    setOptions(nextOptions);
    runGeneration(nextOptions);
  };

  const commitLength = () => {
    const parsed = Number(lengthInput);

    const validLength =
      Number.isInteger(parsed) &&
      parsed >= PASSWORD_MIN_LENGTH &&
      parsed <= PASSWORD_MAX_LENGTH
        ? parsed
        : options.length;

    const nextOptions = {
      ...options,
      length: validLength,
    };

    setLengthInput(String(validLength));
    setOptions(nextOptions);
    runGeneration(nextOptions);
  };

  const toggleOption = (
    key: Exclude<keyof PasswordOptions, 'length'>,
  ) => {
    const nextOptions = {
      ...options,
      [key]: !options[key],
    };

    setOptions(nextOptions);
    runGeneration(nextOptions);
  };

  const selectPreset = (length: number) => {
    const nextOptions = {
      ...options,
      length,
    };

    setLengthInput(String(length));
    setOptions(nextOptions);
    runGeneration(nextOptions);
  };

  const handleCopy = async () => {
    if (!generated) return;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    const requestId = ++copyRequestRef.current;

    setCopied(false);
    setCopyError(null);

    try {
      const success = await copyTextToClipboard(generated.password);

      if (requestId !== copyRequestRef.current) return;

      if (!success) {
        setCopyError('Could not copy the password. Please try again.');
        return;
      }

      setCopied(true);

      copyTimeoutRef.current = window.setTimeout(() => {
        if (requestId === copyRequestRef.current) {
          setCopied(false);
          copyTimeoutRef.current = null;
        }
      }, 1800);
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError(
          'Clipboard access failed. Please check browser permissions.',
        );
      }
    }
  };

  const handleReset = () => {
    setOptions({ ...DEFAULT_OPTIONS });
    setLengthInput(String(PASSWORD_DEFAULT_LENGTH));
    setMasked(true);
    runGeneration({ ...DEFAULT_OPTIONS });
  };

  const strengthStyles = generated
    ? getStrengthStyles(generated.strength.level)
    : null;

  const activeCharacterSets = [
    options.uppercase,
    options.lowercase,
    options.numbers,
    options.symbols,
  ].filter(Boolean).length;

  const sliderValue = clampLength(
    Number.isFinite(Number(lengthInput)) && lengthInput.trim() !== ''
      ? Number(lengthInput)
      : options.length,
  );

  return (
    <div className="space-y-3 pb-3">
      {/* Navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate({ kind: 'home' })}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <ShieldCheck className="h-3 w-3" />
          Local generation
        </span>
      </div>

      {/* Compact heading */}
      <header className="flex items-center gap-3 px-1">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <KeyRound className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            Password Generator
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Generate secure passwords using Web Crypto.
          </p>
        </div>
      </header>

      {/* Password output */}
      <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs dark:border-emerald-900 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Generated password
            </h2>
            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {generated
                ? `${generated.length} characters`
                : 'No password available'}
            </p>
          </div>

          <span
            className={`rounded-full px-2 py-1 text-[9px] font-bold ${
              generated
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
            }`}
          >
            {generated ? 'Ready' : 'Unavailable'}
          </span>
        </div>

        {errorMessage && (
          <AlertBanner
            variant="error"
            title="Generation failed"
            message={errorMessage}
          />
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex min-h-12 items-center justify-between gap-2">
            <div
              className="min-w-0 flex-1 break-all font-mono text-base font-bold leading-relaxed tracking-wider text-emerald-700 dark:text-emerald-300"
              aria-label={masked ? 'Password hidden' : 'Generated password'}
              aria-live="polite"
            >
              {generated
                ? masked
                  ? '•'.repeat(generated.password.length)
                  : generated.password
                : 'Unable to generate password'}
            </div>

            <button
              type="button"
              disabled={!generated}
              onClick={() => setMasked((previous) => !previous)}
              aria-label={masked ? 'Reveal password' : 'Hide password'}
              className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {masked ? (
                <Eye className="h-4 w-4" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              disabled={!generated}
              onClick={() => runGeneration(options)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New
            </button>

            <button
              type="button"
              disabled={!generated}
              onClick={() => void handleCopy()}
              className={`col-span-2 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                copied
                  ? 'bg-emerald-500'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy password
                </>
              )}
            </button>
          </div>
        </div>

        {copyError && (
          <AlertBanner
            variant="error"
            title="Copy failed"
            message={copyError}
          />
        )}

        {/* Strength */}
        {generated && strengthStyles && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                Estimated strength
              </span>
              <span className={`text-[11px] font-extrabold ${strengthStyles.color}`}>
                {generated.strength.label}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((segment) => (
                <div
                  key={segment}
                  className={`h-1.5 rounded-full ${
                    segment <= strengthStyles.segments
                      ? strengthStyles.bar
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/70">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                  Entropy estimate
                </p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-800 dark:text-white">
                  {generated.strength.entropyBits} bits
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/70">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                  Character pool
                </p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-800 dark:text-white">
                  {generated.strength.activePoolSize} characters
                </p>
              </div>
            </div>

            <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
              {strengthStyles.description} {generated.strength.disclaimer}
            </p>
          </div>
        )}
      </section>

      {/* Configuration */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">
              Password settings
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Customize length and character types.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset settings"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {/* Length */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="pw-length-range"
              className="text-[11px] font-bold text-slate-700 dark:text-slate-200"
            >
              Password length
            </label>

            <div className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 dark:border-emerald-900 dark:bg-emerald-950/40">
              <input
                type="number"
                min={PASSWORD_MIN_LENGTH}
                max={PASSWORD_MAX_LENGTH}
                value={lengthInput}
                onChange={(event) => updateLength(event.target.value)}
                onBlur={commitLength}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    commitLength();
                    event.currentTarget.blur();
                  }
                }}
                aria-label="Password length"
                className="w-10 bg-transparent text-center font-mono text-xs font-extrabold text-emerald-800 outline-none dark:text-emerald-300"
              />
              <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                CHARS
              </span>
            </div>
          </div>

          <input
            id="pw-length-range"
            type="range"
            min={PASSWORD_MIN_LENGTH}
            max={PASSWORD_MAX_LENGTH}
            value={sliderValue}
            onChange={(event) => updateLength(event.target.value)}
            className="w-full cursor-pointer accent-emerald-600"
          />

          <div className="flex flex-wrap gap-1.5">
            {LENGTH_PRESETS.filter(
              (length) =>
                length >= PASSWORD_MIN_LENGTH &&
                length <= PASSWORD_MAX_LENGTH,
            ).map((length) => (
              <button
                key={length}
                type="button"
                onClick={() => selectPreset(length)}
                aria-pressed={options.length === length}
                className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                  options.length === length
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {length}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800" />

        {/* Character sets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Character types
            </span>
            <span className="text-[10px] font-semibold text-slate-500">
              {activeCharacterSets}/4 selected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CHARACTER_SETS.map((item) => {
              const active = options[item.key];

              return (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 transition ${
                    active
                      ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleOption(item.key)}
                    className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded accent-emerald-600"
                  />

                  <span className="min-w-0">
                    <span className="block text-[10px] font-bold text-slate-800 dark:text-slate-100">
                      {item.label}
                    </span>
                    <span className="block font-mono text-[9px] text-slate-500 dark:text-slate-400">
                      {item.sample}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          {activeCharacterSets === 0 && (
            <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              Select at least one character type.
            </p>
          )}
        </div>

        {/* Ambiguous characters */}
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/50">
          <input
            type="checkbox"
            checked={options.excludeAmbiguous}
            onChange={() => toggleOption('excludeAmbiguous')}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-emerald-600"
          />

          <span>
            <span className="block text-[10px] font-bold text-slate-800 dark:text-slate-100">
              Exclude ambiguous characters
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500 dark:text-slate-400">
              Avoids characters that look alike: 0, O, 1, l, I.
            </span>
          </span>
        </label>

        <button
          type="button"
          disabled={activeCharacterSets === 0}
          onClick={() => runGeneration(options)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <KeyRound className="h-4 w-4" />
          Generate new password
        </button>

        <p className="text-center text-[9px] text-slate-500 dark:text-slate-400">
          Changing settings automatically generates a new password.
        </p>
      </section>

      {/* Compact security information */}
      <details className="group rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Security and privacy
          </span>
          <span className="text-slate-400 transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>

        <div className="mt-2 space-y-2 border-t border-slate-200 pt-2 text-[10px] leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-400">
          <p>
            <Zap className="mr-1 inline h-3 w-3 text-amber-500" />
            Passwords are generated locally using the browser's Web Crypto API.
            No remote service or password history is used.
          </p>
          <p>
            Copying places the password on your system clipboard. Clear shared
            device clipboards when appropriate.
          </p>
          <p>
            Strength is an estimate based on length and character-pool size.
            It does not check breached-password lists or guarantee security.
          </p>
        </div>
      </details>
    </div>
  );
}
