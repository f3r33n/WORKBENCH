
import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarDays,
  CalendarRange,
  Clock3,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

import {
  calculateDateDifference,
  formatYmdToDmy,
  todayLocalDmy,
} from '../../../core/calculators';

import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { HybridDateInput } from '../components/HybridDateInput';

export function DateDifferenceTool() {
  const [startDateInput, setStartDateInput] = useState(() => todayLocalDmy());
  const [endDateInput, setEndDateInput] = useState(() => todayLocalDmy());
  const [hasCalculated, setHasCalculated] = useState(false);

  const evaluation = useMemo(() => {
    if (!hasCalculated) return null;

    return calculateDateDifference(startDateInput, endDateInput);
  }, [startDateInput, endDateInput, hasCalculated]);

  const handleSwap = () => {
    setStartDateInput(endDateInput);
    setEndDateInput(startDateInput);
    setHasCalculated(false);
  };

  const handleReset = () => {
    const today = todayLocalDmy();

    setStartDateInput(today);
    setEndDateInput(today);
    setHasCalculated(false);
  };

  const handleSetEndToday = () => {
    setEndDateInput(todayLocalDmy());
    setHasCalculated(false);
  };

  const handleSetStartToday = () => {
    setStartDateInput(todayLocalDmy());
    setHasCalculated(false);
  };

  const result = evaluation?.ok ? evaluation.data : null;

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950">
            <CalendarRange className="h-5 w-5" />
          </div>
          <span className="text-xs font-extrabold uppercase tracking-wider">
            Date Difference
          </span>
        </div>

        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Calculate time between dates
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Find the exact difference in years, months, days and more.
        </p>
      </div>

      {/* Input Section */}
      <section className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              Select Your Dates
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Both dates initially default to today.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2">

          {/* Start Date */}
          <div className="min-w-0 space-y-2">
            <HybridDateInput
              id="diff-start-input"
              label="Start Date"
              value={startDateInput}
              onChange={(value) => {
                setStartDateInput(value);
                setHasCalculated(false);
              }}
              hint="Beginning of the period"
            />

            <button
              type="button"
              onClick={handleSetStartToday}
              className="text-xs font-bold text-emerald-700 transition hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Use today's date
            </button>
          </div>

          {/* End Date */}
          <div className="min-w-0 space-y-2">
            <HybridDateInput
              id="diff-end-input"
              label="End Date"
              value={endDateInput}
              onChange={(value) => {
                setEndDateInput(value);
                setHasCalculated(false);
              }}
              hint="End of the period"
            />

            <button
              type="button"
              onClick={handleSetEndToday}
              className="text-xs font-bold text-emerald-700 transition hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Use today's date
            </button>
          </div>
        </div>

        {/* Swap Dates */}
        <button
          type="button"
          onClick={handleSwap}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Swap Start and End Dates
        </button>

        {/* Calculate */}
        <button
          type="button"
          onClick={() => setHasCalculated(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:from-emerald-700 hover:to-green-700 active:scale-[0.99]"
        >
          <CalendarRange className="h-4 w-4" />
          Calculate Difference
        </button>

        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
          Enter dates manually or select them from the calendar.
        </p>
      </section>

      {/* Initial State */}
      {!hasCalculated && (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-8 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
            <CalendarDays className="h-6 w-6" />
          </div>

          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            Ready to calculate
          </h3>

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Choose your start and end dates, then calculate the exact time
            between them.
          </p>
        </section>
      )}

      {/* Error State */}
      {evaluation && !evaluation.ok && (
        <AlertBanner
          variant="error"
          title="Unable to Calculate Difference"
          message={evaluation.error}
        />
      )}

      {/* Results */}
      {result && (
        <section className="space-y-4">

          {/* Main Result */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-800/60 dark:bg-gradient-to-br dark:from-emerald-950 dark:via-slate-900 dark:to-slate-800">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />

            <div className="relative space-y-3">
              <div className="flex items-center gap-2 text-emerald-300">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  Time Between Dates
                </span>
              </div>

              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {formatYmdToDmy(result.startIso)}
                <span className="mx-2 text-emerald-400">→</span>
                {formatYmdToDmy(result.endIso)}
              </div>

              <div className="text-xl font-black leading-snug tracking-tight text-slate-900 dark:text-white min-[420px]:text-2xl">
                {result.order === 'same-day'
                  ? 'Same Date'
                  : `${result.years} year${result.years === 1 ? '' : 's'}, ${result.months} month${result.months === 1 ? '' : 's'}, ${result.days} day${result.days === 1 ? '' : 's'}`}
              </div>

              <div className="border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
                {result.order === 'same-day'
                  ? 'Both dates are identical.'
                  : 'Exact calendar difference between the selected dates.'}
              </div>
            </div>
          </div>

          {/* Calendar Breakdown */}
          <div className="grid grid-cols-3 gap-2.5 text-center">

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/50">
              <div className="font-mono text-2xl font-black text-emerald-900 dark:text-emerald-300">
                {result.years}
              </div>
              <div className="mt-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                Years
              </div>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-900 dark:bg-sky-950/50">
              <div className="font-mono text-2xl font-black text-sky-900 dark:text-sky-300">
                {result.months}
              </div>
              <div className="mt-1 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                Months
              </div>
            </div>

            <div className="rounded-2xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900 dark:bg-violet-950/50">
              <div className="font-mono text-2xl font-black text-violet-900 dark:text-violet-300">
                {result.days}
              </div>
              <div className="mt-1 text-[11px] font-bold text-violet-700 dark:text-violet-400">
                Days
              </div>
            </div>
          </div>

          {/* Additional Details */}
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <CalendarDays className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Total Days
                </span>
              </div>

              <div className="mt-2 font-mono text-xl font-black text-slate-900 dark:text-slate-100">
                {result.totalDays.toLocaleString()}
              </div>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Calendar days between dates
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Clock3 className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Total Weeks
                </span>
              </div>

              <div className="mt-2 font-mono text-xl font-black text-slate-900 dark:text-slate-100">
                {result.weeks.toLocaleString()}
              </div>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Complete weeks
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900 min-[420px]:col-span-2">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <CalendarRange className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Remaining Days After Weeks
                </span>
              </div>

              <div className="mt-2 font-mono text-xl font-black text-slate-900 dark:text-slate-100">
                {result.remainingDaysAfterWeeks}
              </div>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Extra days beyond complete weeks
              </p>
            </div>
          </div>

          {/* Reversed Dates Notice */}
          {result.order === 'reversed' && (
            <AlertBanner
              variant="info"
              message="Your end date is earlier than your start date. The calculator displays the absolute difference between the two dates."
            />
          )}
        </section>
      )}
    </div>
  );
}
