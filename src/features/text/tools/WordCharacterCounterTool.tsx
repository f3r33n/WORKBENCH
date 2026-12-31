
import { useEffect, useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import {
  formatReadingEstimate,
  type TextStatistics,
} from '../../../core/text';
import { executeTextAction } from '../../../workers/textWorkerClient';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';

// Tool 5: Word & Character Counter

const EMPTY_STATS: TextStatistics = {
  charactersWithSpaces: 0,
  charactersWithoutSpaces: 0,
  wordCount: 0,
  lineCount: 0,
  paragraphCount: 0,
  averageWordLength: 0,
  estimatedReadingMinutes: 0,
  estimatedReadingLabel: '0 sec (estimate)',
  wordsPerMinute: 200,
  wordRuleDescription:
    'Words are counted as Unicode letter/number sequences (with internal apostrophes or hyphens); standalone punctuation is excluded.',
};

export function WordCharacterCounterTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [wordsPerMinute, setWordsPerMinute] = useState(200);
  const [stats, setStats] = useState<TextStatistics>(EMPTY_STATS);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (rawText.length === 0) {
      return;
    }

    const timer = setTimeout(() => {
      void calculateStatistics();
    }, 180);

    async function calculateStatistics() {
      try {
        const response = await executeTextAction<TextStatistics>({
          type: 'stats',
          rawText,
          wordsPerMinute: 200,
        });

        if (cancelled) return;

        if (response.ok) {
          setStats(response.data);
          setError(null);
        } else {
          setError(response.error);
        }
      } catch {
        if (!cancelled) {
          setError('Could not calculate text statistics. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setIsCalculating(false);
        }
      }
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rawText]);

  // WPM changes only require a small calculation using the existing word count.
  const readingEstimate = useMemo(
    () => formatReadingEstimate(stats.wordCount, wordsPerMinute),
    [stats.wordCount, wordsPerMinute],
  );

  const displayedStats = rawText.length === 0 ? EMPTY_STATS : stats;

  const metricCards = [
    {
      label: 'Total Words',
      value: displayedStats.wordCount.toLocaleString(),
      style: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    },
    {
      label: 'Characters (with spaces)',
      value: displayedStats.charactersWithSpaces.toLocaleString(),
      style: 'border-sky-200 bg-sky-50 text-sky-950',
    },
    {
      label: 'Characters (no spaces)',
      value: displayedStats.charactersWithoutSpaces.toLocaleString(),
      style: 'border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200',
    },
    {
      label: 'Total Lines',
      value: displayedStats.lineCount.toLocaleString(),
      style: 'border-amber-200 bg-amber-50 text-amber-950',
    },
    {
      label: 'Paragraphs',
      value: displayedStats.paragraphCount.toLocaleString(),
      style: 'border-violet-200 bg-violet-50 text-violet-950 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200',
    },
    {
      label: 'Avg. Word Length',
      value: `${displayedStats.averageWordLength} chars`,
      style: 'border-indigo-200 bg-indigo-50 text-indigo-950 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200',
    },
  ];

  const handleTextChange = (
    text: string,
    name?: string | null,
  ) => {
    setRawText(text);

    if (name !== undefined) {
      setFileName(name);
    }

    setError(null);

    if (text.length === 0) {
      setStats(EMPTY_STATS);
      setIsCalculating(false);
    } else {
      setIsCalculating(true);
    }
  };

  const handleClear = () => {
    setRawText('');
    setStats(EMPTY_STATS);
    setError(null);
    setIsCalculating(false);
  };

  const handleReset = () => {
    handleClear();
    setFileName(null);
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        isProcessing={isCalculating}
        placeholder="Type, paste, or drop text here to see live word and character statistics..."
        onRawTextChange={handleTextChange}
        onClear={handleClear}
        onReset={handleReset}
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-2 gap-2.5 min-[460px]:grid-cols-3">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl border p-3.5 shadow-2xs ${card.style}`}
          >
            <div className="text-[11px] font-semibold opacity-80">
              {card.label}
            </div>
            <div className="mt-1 text-lg font-extrabold tracking-tight">
              {card.value}
            </div>
          </div>
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Estimated Reading Time
          </div>
          <div className="mt-0.5 text-base font-extrabold text-slate-900">
            {readingEstimate.label}
          </div>
          <p className="text-[11px] text-slate-500">
            Estimate calculated at {wordsPerMinute} words per minute. Actual reading speed varies.
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
          <span>Pace:</span>
          <select
            value={wordsPerMinute}
            onChange={(event) => setWordsPerMinute(Number(event.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value={150}>150 WPM (Careful)</option>
            <option value={200}>200 WPM (Average)</option>
            <option value={250}>250 WPM (Fast)</option>
            <option value={300}>300 WPM (Skimming)</option>
          </select>
        </label>
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <span>{displayedStats.wordRuleDescription}</span>
      </div>
    </div>
  );
}
