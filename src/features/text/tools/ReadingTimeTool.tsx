import { useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateDetailedReadingTimeFromStats,
  DEFAULT_READING_WPM,
  MAX_READING_WPM,
  MIN_READING_WPM,
  type ReadingTextStatistics,
} from '../../../core/text/slugAndReading';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Text Tool 10: Adjustable Reading Time Calculator

const WPM_PRESETS = [150, 200, 250, 300] as const;
const CALCULATION_DEBOUNCE_MS = 180;

const EMPTY_STATS: ReadingTextStatistics = {
  wordCount: 0,
  charactersWithSpaces: 0,
  charactersWithoutSpaces: 0,
  paragraphCount: 0,
};

interface CalculationState {
  sourceText: string;
  stats: ReadingTextStatistics | null;
  error: string | null;
}

export function ReadingTimeTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [wpm, setWpm] = useState(DEFAULT_READING_WPM);
  const [calculation, setCalculation] = useState<CalculationState | null>(
    null,
  );

  const requestSequence = useRef(0);

  useEffect(() => {
    if (rawText === '') return;

    const requestId = ++requestSequence.current;
    const sequenceAtStart = requestSequence.current;
    let cancelled = false;

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const response = await executeTextAction<ReadingTextStatistics>({
            type: 'readingStats',
            rawText,
          });

          if (cancelled || requestSequence.current !== requestId) return;

          if (response.ok) {
            setCalculation({
              sourceText: rawText,
              stats: response.data,
              error: null,
            });
          } else {
            setCalculation({
              sourceText: rawText,
              stats: null,
              error: response.error,
            });
          }
        } catch {
          if (cancelled || requestSequence.current !== requestId) return;

          setCalculation({
            sourceText: rawText,
            stats: null,
            error: 'Reading statistics could not be calculated. Please try again.',
          });
        }
      })();
    }, CALCULATION_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);

      if (sequenceAtStart === requestId) {
        requestSequence.current = sequenceAtStart + 1;
      }
    };
  }, [rawText]);

  const currentCalculation =
    calculation?.sourceText === rawText ? calculation : null;

  const currentStats =
    rawText === ''
      ? EMPTY_STATS
      : currentCalculation?.stats ?? null;

  const isProcessing =
    rawText !== '' &&
    currentStats === null &&
    currentCalculation?.error == null;

  const result = useMemo(
    () =>
      currentStats
        ? calculateDetailedReadingTimeFromStats(currentStats, wpm)
        : null,
    [currentStats, wpm],
  );

  const slowEstimate = useMemo(
    () =>
      currentStats
        ? calculateDetailedReadingTimeFromStats(currentStats, 150)
        : null,
    [currentStats],
  );

  const fastEstimate = useMemo(
    () =>
      currentStats
        ? calculateDetailedReadingTimeFromStats(currentStats, 300)
        : null,
    [currentStats],
  );

  const handleTextChange = (text: string, name?: string | null) => {
    setRawText(text);

    if (name !== undefined) {
      setFileName(name);
    }
  };

  const handleClear = () => {
    setRawText('');
    setFileName(null);
    setCalculation(null);
  };

  const handleReset = () => {
    setRawText('');
    setFileName(null);
    setCalculation(null);
    setWpm(DEFAULT_READING_WPM);
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        onRawTextChange={handleTextChange}
        onClear={handleClear}
        onReset={handleReset}
        isProcessing={isProcessing}
        error={currentCalculation?.error}
        placeholder="Paste an article, script, or essay to estimate reading time..."
      />

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label
            htmlFor="wpm-range"
            className="font-bold text-slate-800 dark:text-slate-100"
          >
            Reading Speed ({wpm} words/min)
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            {WPM_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setWpm(preset)}
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  wpm === preset
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {preset} WPM
              </button>
            ))}
          </div>
        </div>

        <input
          id="wpm-range"
          type="range"
          min={MIN_READING_WPM}
          max={MAX_READING_WPM}
          step={10}
          value={wpm}
          onChange={(event) => setWpm(Number(event.target.value))}
          className="w-full cursor-pointer accent-emerald-600"
        />

        <div className="flex justify-between text-[10px] text-slate-400">
          <span>{MIN_READING_WPM} WPM</span>
          <span>{MAX_READING_WPM} WPM</span>
        </div>
      </section>

      <section className="space-y-2.5">
        <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Estimated Reading Time
            </div>

            <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-950 dark:text-emerald-100">
              {result?.formattedTime ?? (isProcessing ? 'Calculating...' : '—')}
            </div>

            <div className="mt-0.5 text-[11px] text-emerald-800 dark:text-emerald-300">
              {result
                ? `At ${result.wordsPerMinute} words per minute`
                : 'Based on your selected reading speed'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {result?.wordCount.toLocaleString() ?? '—'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                Words
              </div>
            </div>

            <div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {result?.paragraphCount.toLocaleString() ?? '—'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                Paragraphs
              </div>
            </div>

            <div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {result?.charactersWithSpaces.toLocaleString() ?? '—'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                Characters
              </div>
            </div>

            <div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {result?.charactersWithoutSpaces.toLocaleString() ?? '—'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                Without spaces
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            Reading time range
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Slower · 150 WPM
              </div>
              <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                {slowEstimate?.formattedTime ?? '—'}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Faster · 300 WPM
              </div>
              <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                {fastEstimate?.formattedTime ?? '—'}
              </div>
            </div>
          </div>

          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            These are estimates based on word count. Actual reading time varies
            with reading speed, text difficulty, and pauses.
          </p>
        </div>
      </section>
    </div>
  );
}