
import { useMemo, useState } from 'react';
import {
  Cake,
  CalendarDays,
  Clock3,
  RotateCcw,
} from 'lucide-react';

import {
  calculateExactAge,
  formatYmdToDmy,
  todayLocalDmy,
} from '../../../core/calculators';

import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { HybridDateInput } from '../components/HybridDateInput';

export function AgeCalculatorTool() {
  const [birthDateInput, setBirthDateInput] = useState('');
  const [referenceDateInput, setReferenceDateInput] = useState(
    () => todayLocalDmy(),
  );
  const [hasCalculated, setHasCalculated] = useState(false);

  const evaluation = useMemo(() => {
    if (!hasCalculated || !birthDateInput.trim()) {
      return null;
    }

    return calculateExactAge(
      birthDateInput,
      referenceDateInput.trim() || todayLocalDmy(),
    );
  }, [birthDateInput, referenceDateInput, hasCalculated]);

  const age = evaluation?.ok ? evaluation.data : null;

  const handleReset = () => {
    setBirthDateInput('');
    setReferenceDateInput(todayLocalDmy());
    setHasCalculated(false);
  };

  const handleCalculate = () => {
    setHasCalculated(true);
  };

  const handleBirthDateChange = (value: string) => {
    setBirthDateInput(value);
    setHasCalculated(false);
  };

  const handleReferenceDateChange = (value: string) => {
    setReferenceDateInput(value);
    setHasCalculated(false);
  };

  const handleReferenceToday = () => {
    setReferenceDateInput(todayLocalDmy());
    setHasCalculated(false);
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <Cake className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Age Calculator
          </h2>
          <p className="text-xs text-slate-500">
            Calculate your exact calendar age.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Reset age calculator"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </header>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <HybridDateInput
          id="age-birth-input"
          label="Date of Birth"
          value={birthDateInput}
          onChange={handleBirthDateChange}
          hint="DD/MM/YYYY"
        />

        <div className="space-y-1.5">
          <HybridDateInput
            id="age-ref-input"
            label="Calculate Age As Of"
            value={referenceDateInput}
            onChange={handleReferenceDateChange}
            hint="Defaults to today"
          />

          <button
            type="button"
            onClick={handleReferenceToday}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 dark:text-emerald-400"
          >
            Use today's date
          </button>
        </div>

        <button
          type="button"
          onClick={handleCalculate}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
        >
          <CalendarDays className="h-4 w-4" />
          Calculate Age
        </button>

        <p className="text-center text-[11px] text-slate-400">
          Leave the reference date empty to use today.
        </p>
      </section>

      {!hasCalculated && (
        <div className="rounded-xl border border-dashed border-slate-300 px-4 py-7 text-center dark:border-slate-700">
          <CalendarDays className="mx-auto mb-2 h-7 w-7 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Ready to calculate
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Enter your birth date and calculate your age.
          </p>
        </div>
      )}

      {hasCalculated && !birthDateInput.trim() && (
        <AlertBanner
          variant="warning"
          title="Date of birth required"
          message="Enter your birth date to calculate your age."
        />
      )}

      {evaluation && !evaluation.ok && (
        <AlertBanner
          variant="error"
          title="Unable to calculate age"
          message={evaluation.error}
        />
      )}

      {age && (
        <section
          className="space-y-3"
          aria-live="polite"
          aria-label="Age calculation result"
        >
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="mb-3 flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
              <Cake className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wide">
                Your exact age
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-white/80 p-2 dark:bg-slate-900/70">
                <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {age.years}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  Years
                </div>
              </div>

              <div className="rounded-lg bg-white/80 p-2 dark:bg-slate-900/70">
                <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {age.months}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  Months
                </div>
              </div>

              <div className="rounded-lg bg-white/80 p-2 dark:bg-slate-900/70">
                <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {age.days}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  Days
                </div>
              </div>
            </div>

            <p className="mt-3 border-t border-emerald-200 pt-2 text-xs leading-relaxed text-slate-600 dark:border-emerald-800 dark:text-slate-300">
              Born on <strong>{formatYmdToDmy(age.birthIso)}</strong>
              <br />
              Calculated as of{' '}
              <strong>{formatYmdToDmy(age.referenceIso)}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-1.5 text-slate-500">
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Total days lived
                </span>
              </div>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100">
                {age.totalDays.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-1.5 text-slate-500">
                <Clock3 className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Next birthday
                </span>
              </div>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100">
                {age.daysUntilNextBirthday}
              </p>
              <p className="text-[11px] text-slate-500">Days remaining</p>
            </div>
          </div>

          {age.isLeapYearBirth && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              Born in a leap year. February 29 birthdays are treated as
              February 28 in non-leap years.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
