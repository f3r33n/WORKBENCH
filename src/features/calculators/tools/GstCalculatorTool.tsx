
import { useMemo, useState } from 'react';
import {
  RotateCcw,
  Receipt,
  Percent,
  Calculator,
  Globe2,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  Wallet,
} from 'lucide-react';

import {
  calculateGst,
  COMMON_INDIAN_GST_RATES,
  type GstMode,
} from '../../../core/calculators';

import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Calculator Tool 6: Global GST / VAT / Sales Tax Calculator

const DEFAULT_AMOUNT = '1000';
const DEFAULT_RATE = '18';
const DEFAULT_CURRENCY = 'INR';

const CURRENCY_PRESETS = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'CAD',
  'AUD',
  'AED',
  'SAR',
  'CHF',
] as const;

const inputClass =
  'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900';

function formatAmount(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function GstCalculatorTool() {
  const [amountInput, setAmountInput] = useState(DEFAULT_AMOUNT);
  const [rateInput, setRateInput] = useState(DEFAULT_RATE);
  const [currencyInput, setCurrencyInput] = useState(DEFAULT_CURRENCY);
  const [mode, setMode] = useState<GstMode>('exclusive');

  const currency = currencyInput.trim().toUpperCase() || DEFAULT_CURRENCY;

  const result = useMemo(() => {
    if (amountInput.trim() === '' || rateInput.trim() === '') {
      return null;
    }

    const amount = Number(amountInput);
    const gstRatePercent = Number(rateInput);

    if (
      !Number.isFinite(amount) ||
      !Number.isFinite(gstRatePercent)
    ) {
      return {
        ok: false as const,
        error: 'Please enter valid numeric values for the amount and tax rate.',
      };
    }

    return calculateGst({
      amount,
      gstRatePercent,
      mode,
    });
  }, [amountInput, rateInput, mode]);

  const handleReset = () => {
    setAmountInput(DEFAULT_AMOUNT);
    setRateInput(DEFAULT_RATE);
    setCurrencyInput(DEFAULT_CURRENCY);
    setMode('exclusive');
  };

  const isValidResult = result?.ok === true;



  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Receipt className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              GST / Tax Calculator
            </h2>

            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Calculate GST, VAT or sales tax for different currencies and rates.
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

      {/* Calculation mode */}
      <section className={`${cardClass} space-y-3`}>
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />

          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            Calculation Type
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('exclusive')}
            aria-pressed={mode === 'exclusive'}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
              mode === 'exclusive'
                ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-slate-50 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-800'
            }`}
          >
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                mode === 'exclusive'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-500 dark:bg-slate-700 dark:text-slate-400'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
            </div>

            <div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                Add Tax
              </div>

              <p className="mt-1 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                Calculate tax on top of the base amount.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('inclusive')}
            aria-pressed={mode === 'inclusive'}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
              mode === 'inclusive'
                ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-slate-50 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-800'
            }`}
          >
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                mode === 'inclusive'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-500 dark:bg-slate-700 dark:text-slate-400'
              }`}
            >
              <ArrowDownRight className="h-4 w-4" />
            </div>

            <div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                Remove Tax
              </div>

              <p className="mt-1 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                Extract tax already included in the total.
              </p>
            </div>
          </button>
        </div>

        <div className="rounded-xl border border-sky-100 bg-sky-50 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30">
          <p className="text-[11px] leading-relaxed text-sky-800 dark:text-sky-300">
            {mode === 'exclusive'
              ? 'You enter the pre-tax amount. The calculator adds the specified tax to it.'
              : 'You enter the tax-inclusive total. The calculator separates the original amount and included tax.'}
          </p>
        </div>
      </section>

      {/* Inputs */}
      <section className={`${cardClass} space-y-4`}>
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />

          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            Amount & Tax Details
          </h3>
        </div>

        {/* Currency */}
        <div className="space-y-1.5">
          <label
            htmlFor="gst-currency"
            className="text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            Currency Code
          </label>

          <input
            id="gst-currency"
            type="text"
            maxLength={6}
            value={currencyInput}
            onChange={(e) =>
              setCurrencyInput(
                e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase(),
              )
            }
            placeholder="e.g. INR, USD, EUR"
            className={inputClass}
          />

          <div className="flex flex-wrap gap-1.5 pt-1">
            {CURRENCY_PRESETS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setCurrencyInput(code)}
                aria-pressed={currency === code}
                className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                  currency === code
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <p className="text-[10px] text-slate-400 dark:text-slate-500">
            Enter any currency code. This changes the display label, not the exchange rate.
          </p>
        </div>

        {/* Amount and rate */}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {mode === 'exclusive'
                ? 'Base Amount (Before Tax)'
                : 'Total Amount (Including Tax)'}
            </span>

            <input
              type="number"
              min="0"
              step="any"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="e.g. 1000"
              className={inputClass}
            />

            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
              Enter the amount to calculate.
            </span>
          </label>

          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Tax Rate (%)
            </span>

            <div className="relative">
              <input
                type="number"
                min="0"
                step="any"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                placeholder="e.g. 18"
                className={`${inputClass} pr-9`}
              />

              <Percent className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
              Enter the applicable rate for your jurisdiction.
            </span>
          </label>
        </div>

        {/* Indian presets */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
              Common Indian GST Rates
            </span>

            <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[9px] font-bold text-orange-800 dark:bg-orange-950/50 dark:text-orange-300">
              INDIA ONLY
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {COMMON_INDIAN_GST_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setRateInput(String(rate))}
                aria-pressed={Number(rateInput) === rate}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                  Number(rateInput) === rate
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700'
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>

          <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
            These presets are for Indian GST. For other countries, enter the relevant VAT, GST or sales tax rate manually.
          </p>
        </div>

        {/* International note */}
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />

          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Tax rates and rules differ by country and product. This tool performs a mathematical calculation using the rate you provide; it does not determine the legally applicable rate.
          </p>
        </div>
      </section>

      {/* Empty state */}
      {!result && (
        <AlertBanner
          variant="info"
          title="Ready to calculate"
          message="Enter an amount and tax rate to see the tax breakdown and final amount."
        />
      )}

      {/* Error state */}
      {result && !result.ok && (
        <AlertBanner
          variant="error"
          title="Invalid Tax Input"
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
                  {mode === 'exclusive'
                    ? 'Final Amount Including Tax'
                    : 'Original Amount Before Tax'}
                </span>
              </div>

              <div className="break-all font-mono text-3xl font-black tracking-tight text-emerald-950 dark:text-emerald-100">
                {formatAmount(
                  mode === 'exclusive'
                    ? result.data.finalAmount
                    : result.data.baseAmount,
                  currency,
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-emerald-200/80 pt-3 dark:border-emerald-800/70">
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                  {result.data.gstRatePercent}% tax rate
                </span>

                <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
                  {mode === 'exclusive'
                    ? 'Tax added to base amount'
                    : 'Tax extracted from total'}
                </span>
              </div>
            </div>
          </section>

          {/* Three summary cards */}
          <section className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                Base Amount
              </div>

              <div className="break-all font-mono text-base font-extrabold text-slate-900 dark:text-slate-100">
                {formatAmount(result.data.baseAmount, currency)}
              </div>

              <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                Before tax
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
              <div className="mb-1 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                Tax Amount
              </div>

              <div className="break-all font-mono text-base font-extrabold text-amber-950 dark:text-amber-100">
                {formatAmount(result.data.gstAmount, currency)}
              </div>

              <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-400">
                {result.data.gstRatePercent}% applied
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
              <div className="mb-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                Final Amount
              </div>

              <div className="break-all font-mono text-base font-extrabold text-emerald-950 dark:text-emerald-100">
                {formatAmount(result.data.finalAmount, currency)}
              </div>

              <p className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-400">
                Including tax
              </p>
            </div>
          </section>

          {/* Calculation breakdown */}
          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />

              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                Calculation Breakdown
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  {mode === 'exclusive'
                    ? 'Original base amount'
                    : 'Amount before tax'}
                </span>

                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {formatAmount(result.data.baseAmount, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Tax ({result.data.gstRatePercent}%)
                </span>

                <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                  {formatAmount(result.data.gstAmount, currency)}
                </span>
              </div>

              <div className="border-t border-dashed border-slate-200 pt-2.5 dark:border-slate-700">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    Total including tax
                  </span>

                  <span className="font-mono text-base font-black text-slate-900 dark:text-slate-100">
                    {formatAmount(result.data.finalAmount, currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Formula */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <h3 className="mb-2 text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
              How the calculation works
            </h3>

            {mode === 'exclusive' ? (
              <>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Tax = Base Amount × Tax Rate ÷ 100
                </p>

                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Final Amount = Base Amount + Tax
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Base Amount = Inclusive Amount ÷ (1 + Tax Rate ÷ 100)
                </p>

                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Tax = Inclusive Amount − Base Amount
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
