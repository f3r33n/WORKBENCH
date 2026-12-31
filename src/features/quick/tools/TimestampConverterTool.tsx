
import { useEffect, useMemo, useRef, useState  } from 'react';
import {
  Check,
  Clock,
  Copy,
  RotateCcw,
  CalendarClock,
  ArrowLeftRight,
  Globe,
  Timer,
  Hash,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  convertDateStringToTimestamp,
  convertUnixTimestampToDate,
  getCurrentTimestampResult,
  type NaiveDateTimezone,
  type TimestampUnit,
} from '../../../core/quick';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Unix Timestamp Converter

type ConversionDirection = 'unix-to-date' | 'date-to-unix';

export function TimestampConverterTool() {
  const [direction, setDirection] =
    useState<ConversionDirection>('unix-to-date');

  const [unixInput, setUnixInput] = useState('');
  const [unit, setUnit] = useState<TimestampUnit>('seconds');
  const [dateInput, setDateInput] = useState('');
  const [naiveTimezone, setNaiveTimezone] =
    useState<NaiveDateTimezone>('utc');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const copyRequestRef = useRef(0);

  const clearCopyFeedback = () => {
    copyRequestRef.current += 1;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedKey(null);
    setCopyError(null);
  };

  const showCopiedFeedback = (key: string, requestId: number) => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
    }

    setCopiedKey(key);

    copyTimeoutRef.current = window.setTimeout(() => {
      if (copyRequestRef.current === requestId) {
        setCopiedKey(null);
        copyTimeoutRef.current = null;
      }
    }, 1500);
  };

  useEffect(() => {
    return () => {
      copyRequestRef.current += 1;

      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);
  const result = useMemo(() => {
    if (direction === 'unix-to-date') {
      if (unixInput.trim() === '') return null;
      return convertUnixTimestampToDate(unixInput, unit);
    }

    if (dateInput.trim() === '') return null;
    return convertDateStringToTimestamp(dateInput, naiveTimezone);
  }, [direction, unixInput, unit, dateInput, naiveTimezone]);

    const handleUseCurrentTime = () => {
    clearCopyFeedback();

    const now = getCurrentTimestampResult();

    if (direction === 'unix-to-date') {
      setUnixInput(
        unit === 'seconds'
          ? String(now.unixSeconds)
          : String(now.unixMilliseconds),
      );
    } else {
      setDateInput(now.iso8601Utc);
    }
  };
    const handleCopyField = async (key: string, value: string) => {
    const requestId = ++copyRequestRef.current;

    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedKey(null);
    setCopyError(null);

    try {
      const ok = await copyTextToClipboard(value);

      if (requestId !== copyRequestRef.current) return;

      if (ok) {
        showCopiedFeedback(key, requestId);
      } else {
        setCopyError('Unable to copy this value. Check clipboard permissions.');
      }
    } catch {
      if (requestId === copyRequestRef.current) {
        setCopyError('Clipboard access failed. Check browser permissions.');
      }
    }
  };

    const handleReset = () => {
    clearCopyFeedback();
    setUnixInput('');
    setDateInput('');
    setUnit('seconds');
    setNaiveTimezone('utc');
  };

  const handleDirectionChange = (next: ConversionDirection) => {
    clearCopyFeedback();
    setDirection(next);
  };

  const outputRows = result?.ok
    ? [
        {
          key: 'iso',
          label: 'ISO 8601',
          value: result.data.iso8601Utc,
          description: 'Standard UTC date format',
          icon: CalendarClock,
        },
        {
          key: 'local',
          label: 'Local Time',
          value: result.data.localReadable,
          description: 'Your system timezone',
          icon: Clock,
        },
        {
          key: 'utc',
          label: 'UTC Readable',
          value: result.data.utcReadable,
          description: 'Coordinated Universal Time',
          icon: Globe,
        },
        {
          key: 'sec',
          label: 'Unix Seconds',
          value: String(result.data.unixSeconds),
          description: '10-digit style timestamp',
          icon: Timer,
        },
        {
          key: 'ms',
          label: 'Unix Milliseconds',
          value: String(result.data.unixMilliseconds),
          description: '13-digit style timestamp',
          icon: Hash,
        },
      ]
    : [];

  return (
    <div className="space-y-3.5">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CalendarClock className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Timestamp Converter
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Convert Unix timestamps and readable dates.
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400">
          Date & Time
        </span>
      </div>

      {/* Main converter */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">

        {/* Direction selector */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Conversion Direction
            </h3>

            <button
              type="button"
              onClick={() =>
                handleDirectionChange(
                  direction === 'unix-to-date'
                    ? 'date-to-unix'
                    : 'unix-to-date',
                )
              }
              title="Switch conversion direction"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Switch
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleDirectionChange('unix-to-date')}
              className={`rounded-lg px-2 py-2.5 text-[11px] font-bold transition ${
                direction === 'unix-to-date'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Timestamp → Date
            </button>

            <button
              type="button"
              onClick={() => handleDirectionChange('date-to-unix')}
              className={`rounded-lg px-2 py-2.5 text-[11px] font-bold transition ${
                direction === 'date-to-unix'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Date → Timestamp
            </button>
          </div>
        </div>

        {/* Current time and reset */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleUseCurrentTime}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
          >
            <Clock className="h-3.5 w-3.5" />
            Use Current Time
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Timestamp to date */}
        {direction === 'unix-to-date' && (
          <div className="space-y-3">

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Timestamp Unit
                </span>
                <span className="text-[10px] text-slate-400">
                  Choose the input scale
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {clearCopyFeedback(); setUnit('seconds');}}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    unit === 'seconds'
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500/50 dark:bg-emerald-500/10'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <p className={`text-xs font-bold ${
                    unit === 'seconds'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}>
                    Seconds
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    Common 10-digit format
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {clearCopyFeedback(); setUnit('milliseconds');}}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    unit === 'milliseconds'
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500/50 dark:bg-emerald-500/10'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <p className={`text-xs font-bold ${
                    unit === 'milliseconds'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}>
                    Milliseconds
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    Common 13-digit format
                  </p>
                </button>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                Unix Timestamp
              </span>

              <input
                type="text"
                inputMode="decimal"
                value={unixInput}
                onChange={(e) =>  {clearCopyFeedback(); setUnixInput(e.target.value);}}
                placeholder={
                  unit === 'seconds'
                    ? 'e.g. 1700000000'
                    : 'e.g. 1700000000000'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
              />

              <span className="block text-[10px] text-slate-400">
                Negative timestamps are supported for dates before 1 January 1970, if within the converter's supported range.
              </span>
            </label>
          </div>
        )}

        {/* Date to timestamp */}
        {direction === 'date-to-unix' && (
          <div className="space-y-3">

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                Date / ISO 8601 Input
              </span>

              <input
                type="text"
                value={dateInput}
                onChange={(e) => {clearCopyFeedback(); setDateInput(e.target.value);}}
                placeholder="2026-12-10T14:30:00Z"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
              />

              <span className="block text-[10px] text-slate-400">
                Supports ISO 8601 and supported calendar date formats.
              </span>
            </label>

            {/* Timezone handling */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="mb-2 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Timezone Interpretation
                </span>
              </div>

              <p className="mb-2 text-[10px] text-slate-500 dark:text-slate-400">
                If your input has no timezone offset, interpret it as:
              </p>

              <div className="grid grid-cols-2 gap-2">
                {(['utc', 'local'] as const).map((tz) => (
                  <button
                    key={tz}
                    type="button"
                    onClick={() =>  {clearCopyFeedback(); setNaiveTimezone(tz);}}
                    className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition ${
                      naiveTimezone === tz
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {tz === 'utc' ? 'UTC' : 'Local Time'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Empty state */}
      {!result && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <CalendarClock className="mx-auto mb-2 h-6 w-6 text-slate-400" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Waiting for input
          </p>
          <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
            {direction === 'unix-to-date'
              ? 'Enter a Unix timestamp to see its date and time.'
              : 'Enter a date to calculate its Unix timestamp.'}
          </p>
        </div>
      )}

      {/* Conversion error */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Conversion Error"
          message={result.error}
        />
      )}
      {copyError && (
        <AlertBanner
          variant="error"
          title="Copy Failed"
          message={copyError}
        />
      )}

      {/* Successful results */}
      {result?.ok && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-500/30 dark:bg-slate-900">

          {/* Result heading */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Conversion Results
                </h3>
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                Successfully converted.
              </p>
            </div>

            <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              Valid result
            </span>
          </div>

          {/* Unit warning */}
          {result.data.unitWarning && (
            <AlertBanner
              variant="warning"
              title="Check Timestamp Unit"
              message={result.data.unitWarning}
            />
          )}

          {/* Primary result */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                {direction === 'unix-to-date'
                  ? 'Converted UTC Date'
                  : 'Unix Timestamp (Seconds)'}
              </span>

              <button
                type="button"
                onClick={() =>
                  void handleCopyField(
                    direction === 'unix-to-date' ? 'iso' : 'sec',
                    direction === 'unix-to-date'
                      ? result.data.iso8601Utc
                      : String(result.data.unixSeconds),
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-400"
              >
                {copiedKey === (direction === 'unix-to-date' ? 'iso' : 'sec') ? (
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

            <p className="break-all font-mono text-sm font-bold leading-relaxed text-emerald-900 dark:text-emerald-200">
              {direction === 'unix-to-date'
                ? result.data.iso8601Utc
                : result.data.unixSeconds}
            </p>
          </div>

          {/* All converted values */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                All Formats
              </span>
              <span className="text-[10px] text-slate-400">
                Copy any value
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {outputRows.map((row) => {
                const Icon = row.icon;

                return (
                  <div
                    key={row.key}
                    className={`flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 ${
                      row.key === (direction === 'unix-to-date' ? 'iso' : 'sec')
                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70'
                    }`}
                  >
                    <div className="rounded-lg bg-white p-1.5 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                      <Icon className="h-3.5 w-3.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {row.label}
                      </p>
                      <p className="truncate font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                        {row.value}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyField(row.key, row.value)}
                      aria-label={`Copy ${row.label}`}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                    >
                      {copiedKey === row.key ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Result footer */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Timezone-aware conversion
            </span>

            <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {direction === 'unix-to-date'
                ? unit
                : naiveTimezone === 'utc'
                  ? 'UTC input'
                  : 'Local input'}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
