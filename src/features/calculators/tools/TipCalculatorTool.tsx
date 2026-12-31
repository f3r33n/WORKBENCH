
import { useMemo, useState } from 'react';
import {
  Calculator,
  RotateCcw,
  Users,
  Receipt,
  Percent,
  Wallet,
  Utensils,
  Info,
} from 'lucide-react';

import { calculateTip } from '../../../core/calculators';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Calculator Tool 5: Tip & Bill Split Calculator

const QUICK_TIPS = [10, 15, 18, 20, 25] as const;

type CurrencySymbol = '₹' | '$' | '€' | '£';

const CURRENCIES: Array<{
  symbol: CurrencySymbol;
  label: string;
}> = [
  { symbol: '₹', label: 'INR' },
  { symbol: '$', label: 'USD' },
  { symbol: '€', label: 'EUR' },
  { symbol: '£', label: 'GBP' },
];

const DEFAULT_BILL = '120';
const DEFAULT_TIP = '15';
const DEFAULT_SPLIT = '2';

function formatMoney(
  amount: number,
  currency: CurrencySymbol,
): string {
  return `${currency}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const inputClass =
  'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900';

export function TipCalculatorTool() {
  const [billInput, setBillInput] = useState(DEFAULT_BILL);
  const [tipInput, setTipInput] = useState(DEFAULT_TIP);
  const [splitInput, setSplitInput] = useState(DEFAULT_SPLIT);
  const [currency, setCurrency] = useState<CurrencySymbol>('₹');

  const result = useMemo(() => {
    if (
      billInput.trim() === '' ||
      tipInput.trim() === '' ||
      splitInput.trim() === ''
    ) {
      return null;
    }

    const billAmount = Number(billInput);
    const tipPercent = Number(tipInput);
    const splitCount = Number(splitInput);

    if (
      !Number.isFinite(billAmount) ||
      !Number.isFinite(tipPercent) ||
      !Number.isFinite(splitCount)
    ) {
      return {
        ok: false as const,
        error: 'Please enter valid numeric values in all fields.',
      };
    }

    return calculateTip({
      billAmount,
      tipPercent,
      splitCount,
    });
  }, [billInput, tipInput, splitInput]);

  const handleReset = () => {
    setBillInput(DEFAULT_BILL);
    setTipInput(DEFAULT_TIP);
    setSplitInput(DEFAULT_SPLIT);
    setCurrency('₹');
  };

  const isValidResult = result?.ok === true;
  const hasInput = [
    billInput.trim(),
    tipInput.trim(),
    splitInput.trim(),
  ].every(Boolean);

  const selectedTip = Number(tipInput);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Utensils className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              Tip & Bill Split
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Calculate gratuity and divide the final bill between people.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          title="Reset calculator"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Input section */}
      <section className={`${cardClass} space-y-4`}>
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            Bill Details
          </h3>
        </div>

        {/* Currency selector */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
            Currency
          </span>

          <div className="flex flex-wrap gap-2">
            {CURRENCIES.map((item) => (
              <button
                key={item.symbol}
                type="button"
                onClick={() => setCurrency(item.symbol)}
                aria-pressed={currency === item.symbol}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  currency === item.symbol
                    ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700'
                }`}
              >
                {item.symbol} {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main inputs */}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <label className="space-y-1.5 min-w-0">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Original Bill Amount
            </span>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 dark:text-slate-400">
                {currency}
              </span>

              <input
                type="number"
                min="0"
                step="any"
                value={billInput}
                onChange={(e) => setBillInput(e.target.value)}
                placeholder="e.g. 1200"
                aria-label="Original bill amount"
                className={`${inputClass} pl-8`}
              />
            </div>

            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
              Enter the bill before adding the tip.
            </span>
          </label>

          <label className="space-y-1.5 min-w-0">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Number of People
            </span>

            <div className="relative">
              <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={splitInput}
                onChange={(e) => setSplitInput(e.target.value)}
                placeholder="e.g. 4"
                aria-label="Number of people"
                className={`${inputClass} pl-9`}
              />
            </div>

            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
              How many people are sharing the bill?
            </span>
          </label>
        </div>

        {/* Tip percentage */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Percent className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Tip Percentage
          </label>

          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={tipInput}
              onChange={(e) => setTipInput(e.target.value)}
              placeholder="e.g. 15"
              aria-label="Tip percentage"
              className={`${inputClass} pr-9`}
            />

            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              %
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Quick select:
            </span>

            {QUICK_TIPS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setTipInput(String(rate))}
                aria-pressed={selectedTip === rate}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                  selectedTip === rate
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:bg-slate-700'
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>
        </div>

        {/* Calculation note */}
        <div className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50 p-3 dark:border-sky-900/60 dark:bg-sky-950/30">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <p className="text-[11px] leading-relaxed text-sky-800 dark:text-sky-300">
            The tip is calculated on the original bill, then added to the
            bill total before splitting it equally among everyone.
          </p>
        </div>
      </section>

      {/* Empty / error states */}
      {!hasInput && (
        <AlertBanner
          variant="info"
          title="Complete the bill details"
          message="Enter the bill amount, tip percentage and number of people to see the breakdown."
        />
      )}

      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Unable to calculate"
          message={result.error}
        />
      )}

      {/* Results */}
      {isValidResult && result && result.ok && (
        <div className="space-y-3">
          {/* Main result */}
          <section className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-4 shadow-sm dark:border-emerald-900/70 dark:from-emerald-950/60 dark:via-slate-900 dark:to-slate-900">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-200/30 blur-2xl dark:bg-emerald-500/10" />

            <div className="relative space-y-3">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  Each Person Pays
                </span>
              </div>

              <div className="break-all font-mono text-3xl font-black tracking-tight text-emerald-950 dark:text-emerald-100">
                {formatMoney(result.data.totalPerPerson, currency)}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-emerald-200/80 pt-3 dark:border-emerald-800/70">
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                  {splitInput} {Number(splitInput) === 1 ? 'person' : 'people'}
                </span>

                <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
                  Equal share including tip
                </span>
              </div>
            </div>
          </section>

          {/* Summary cards */}
          <section className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-900/70 dark:bg-sky-950/30">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-300">
                <Percent className="h-3.5 w-3.5" />
                Tip Per Person
              </div>

              <div className="break-all font-mono text-lg font-extrabold text-sky-950 dark:text-sky-100">
                {formatMoney(result.data.tipPerPerson, currency)}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                <Receipt className="h-3.5 w-3.5" />
                Total Tip
              </div>

              <div className="break-all font-mono text-lg font-extrabold text-amber-950 dark:text-amber-100">
                {formatMoney(result.data.tipAmount, currency)}
              </div>
            </div>
          </section>

          {/* Full bill breakdown */}
          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                Bill Breakdown
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Original bill
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {formatMoney(Number(billInput), currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Tip ({tipInput}%)
                </span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                  + {formatMoney(result.data.tipAmount, currency)}
                </span>
              </div>

              <div className="border-t border-dashed border-slate-200 pt-2.5 dark:border-slate-700">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    Total bill
                  </span>
                  <span className="font-mono text-base font-black text-slate-900 dark:text-slate-100">
                    {formatMoney(result.data.totalBill, currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Per-person details */}
          <section className="rounded-2xl border border-violet-200 bg-violet-50 p-3.5 dark:border-violet-900/70 dark:bg-violet-950/30">
            <div className="mb-2 flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-700 dark:text-violet-400" />
              <h3 className="text-xs font-extrabold text-violet-900 dark:text-violet-200">
                Individual Share
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-violet-700 dark:text-violet-300">
                  Bill share per person
                </span>
                <span className="font-mono font-bold text-violet-950 dark:text-violet-100">
                  {formatMoney(
                    Number(billInput) / Number(splitInput),
                    currency,
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-violet-700 dark:text-violet-300">
                  Tip share per person
                </span>
                <span className="font-mono font-bold text-violet-950 dark:text-violet-100">
                  {formatMoney(result.data.tipPerPerson, currency)}
                </span>
              </div>

              <div className="border-t border-violet-200 pt-2 dark:border-violet-800">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-extrabold text-violet-900 dark:text-violet-200">
                    Each person pays
                  </span>
                  <span className="font-mono font-black text-violet-950 dark:text-violet-100">
                    {formatMoney(result.data.totalPerPerson, currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Formula explanation */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <h3 className="mb-1 text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
              How it is calculated
            </h3>

            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Tip = Original Bill × Tip Percentage ÷ 100
            </p>

            <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Each Person Pays = (Original Bill + Tip) ÷ Number of People
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
