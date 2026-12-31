
import { useState } from 'react';
import {
  ChevronDown,
  CircleDollarSign,
  Percent,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  TrendingDown,
} from 'lucide-react';

import { calculateDiscount } from '../../../core/calculators';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Discount Calculator — single and stacked discounts.

type CurrencySymbol = '₹' | '$' | '€' | '£';

const CURRENCIES: Array<{
  symbol: CurrencySymbol;
  label: string;
}> = [
  { symbol: '₹', label: 'INR · Indian Rupee' },
  { symbol: '$', label: 'USD · US Dollar' },
  { symbol: '€', label: 'EUR · Euro' },
  { symbol: '£', label: 'GBP · British Pound' },
];

const QUICK_DISCOUNT_PRESETS = ['5', '10', '15', '20', '25', '30', '50'] as const;

function parseDecimalText(
  raw: string,
): { ok: true; value: number } | { ok: false; empty: boolean; error: string } {
  const trimmed = raw.trim();
  if (
  trimmed.includes(',') &&
  !/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed)
) {
  return {
    ok: false,
    empty: false,
    error: `"${trimmed}" is not a valid number.`,
  };
}

const cleaned = trimmed.replace(/,/g, '');
  if (cleaned === '') {
    return {
      ok: false,
      empty: true,
      error: 'Value cannot be empty.',
    };
  }

  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return {
      ok: false,
      empty: false,
      error: `"${raw.trim()}" is not a valid number.`,
    };
  }

  const num = Number(cleaned);

  if (!Number.isFinite(num)) {
    return {
      ok: false,
      empty: false,
      error: 'Number is outside the supported finite range.',
    };
  }

  return { ok: true, value: num };
}

function formatMoney(amount: number, symbol: CurrencySymbol): string {
  return `${symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function evaluateDiscountInputs(
  priceInput: string,
  discountInputs: string[],
) {
  const parsedPrice = parseDecimalText(priceInput);

  if (!parsedPrice.ok) {
    if (parsedPrice.empty) {
      return { status: 'empty' as const };
    }

    return {
      status: 'error' as const,
      error: `Original price: ${parsedPrice.error}`,
    };
  }

  const parsedDiscounts: number[] = [];

  for (let i = 0; i < discountInputs.length; i++) {
    const parsedStep = parseDecimalText(discountInputs[i] ?? '');

    if (!parsedStep.ok) {
      if (parsedStep.empty) {
        return { status: 'empty' as const };
      }

      return {
        status: 'error' as const,
        error: `Discount #${i + 1}: ${parsedStep.error}`,
      };
    }

    parsedDiscounts.push(parsedStep.value);
  }

  const calc = calculateDiscount({
    originalPrice: parsedPrice.value,
    discountPercents: parsedDiscounts,
  });

  if (!calc.ok) {
    return {
      status: 'error' as const,
      error: calc.error,
    };
  }

  return {
    status: 'success' as const,
    data: calc.data,
  };
}

export function DiscountCalculatorTool() {
  const [currency, setCurrency] = useState<CurrencySymbol>('₹');
  const [priceInput, setPriceInput] = useState('1000');
  const [discountInputs, setDiscountInputs] = useState<string[]>(['20']);

  const evaluation = evaluateDiscountInputs(
    priceInput,
    discountInputs,
  );

  const successfulResult =
    evaluation.status === 'success' ? evaluation.data : null;

  const handleReset = () => {
    setPriceInput('');
    setDiscountInputs(['20']);
  };

  const handleApplyPreset = (preset: string) => {
    setDiscountInputs((previous) => {
      const next = [...previous];
      next[0] = preset;
      return next;
    });
  };

  const handleAddDiscount = () => {
    if (discountInputs.length >= 5) return;

    setDiscountInputs((previous) => [...previous, '10']);
  };

  const handleRemoveDiscount = (index: number) => {
    setDiscountInputs((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index),
    );
  };

  const handleDiscountChange = (index: number, value: string) => {
    setDiscountInputs((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    );
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950">
            <Tag className="h-5 w-5" />
          </div>

          <span className="text-xs font-extrabold uppercase tracking-wider">
            Discount Calculator
          </span>
        </div>

        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Calculate your savings
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Find the final price, compare discounts and understand your savings.
        </p>
      </div>

      {/* Main Input Card */}
      <section className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

        {/* Section Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              Price Details
            </h3>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Enter the original price and select your currency.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Currency Selector */}
        <div className="space-y-2">
          <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Currency
          </span>

          <div className="grid grid-cols-4 gap-2">
            {CURRENCIES.map((item) => {
              const active = currency === item.symbol;

              return (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => setCurrency(item.symbol)}
                  aria-label={item.label}
                  aria-pressed={active}
                  title={item.label}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="text-lg font-black">
                    {item.symbol}
                  </span>

                  <span className="text-[9px] font-bold">
                    {item.symbol === '₹'
                      ? 'INR'
                      : item.symbol === '$'
                        ? 'USD'
                        : item.symbol === '€'
                          ? 'EUR'
                          : 'GBP'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Original Price */}
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Original Price
          </span>

          <div className="flex h-14 items-center rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:bg-slate-800">
            <span className="pl-4 pr-2 font-mono text-xl font-black text-emerald-700 dark:text-emerald-400">
              {currency}
            </span>

            <input
              type="text"
              inputMode="decimal"
              value={priceInput}
              onChange={(event) => {
                setPriceInput(event.target.value);
              }}
              placeholder="e.g. 1,499.99"
              aria-label="Original price"
              className="h-full w-full min-w-0 bg-transparent pr-3 font-mono text-lg font-bold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Enter the price before applying any discounts.
          </p>
        </label>

        {/* Discount Section */}
        <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Discount Percentage
              </h3>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Add one or more discounts.
              </p>
            </div>

            {discountInputs.length < 5 && (
              <button
                type="button"
                onClick={handleAddDiscount}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Discount
              </button>
            )}
          </div>

          {/* Quick Presets */}
          <div className="space-y-2">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Quick Discount
            </span>

            <div className="flex flex-wrap gap-2">
              {QUICK_DISCOUNT_PRESETS.map((preset) => {
                const active = discountInputs[0]?.trim() === preset;

                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    aria-pressed={active}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Discount Inputs */}
          <div className="space-y-2.5">
            {discountInputs.map((value, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    Discount {index + 1}
                  </span>

                  {discountInputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDiscount(index)}
                      aria-label={`Remove discount ${index + 1}`}
                      title="Remove this discount"
                      className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-2 flex h-11 items-center rounded-lg border border-slate-200 bg-white transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-slate-600 dark:bg-slate-900">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={value}
                    aria-label={`Discount ${index + 1} percentage`}
                    onChange={(event) =>
                      handleDiscountChange(index, event.target.value)
                    }
                    placeholder="Enter discount"
                    className="h-full w-full min-w-0 bg-transparent px-3 font-mono text-sm font-bold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />

                  <span className="pr-3 font-mono text-lg font-black text-emerald-700 dark:text-emerald-400">
                    %
                  </span>
                </div>
              </div>
            ))}
          </div>

          {discountInputs.length === 5 && (
            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
              Maximum of five stacked discounts reached.
            </p>
          )}

          {discountInputs.length > 1 && (
            <div className="flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2.5 dark:bg-sky-950/40">
              <InfoIcon />
              <p className="text-xs leading-relaxed text-sky-900 dark:text-sky-200">
                Stacked discounts are applied one after another to the
                remaining price, not added together.
              </p>
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
          Results update automatically when your inputs are valid.
        </p>
      </section>

      {/* Empty State */}
      {evaluation.status === 'empty' && (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-8 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
            <Percent className="h-6 w-6" />
          </div>

          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            Your savings start here
          </h3>

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Enter an original price and discount percentage to see your final
            payable amount and total savings.
          </p>
        </section>
      )}

      {/* Validation */}
      {evaluation.status === 'error' && (
        <AlertBanner
          variant="error"
          title="Check Your Discount Details"
          message={evaluation.error}
        />
      )}

      {/* Successful Results */}
      {successfulResult && (
        <section className="space-y-4">

          {/* Final Payable Amount */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-slate-50 p-5 shadow-sm dark:border-emerald-800/60 dark:from-emerald-950 dark:via-slate-900 dark:to-slate-800">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />

            <div className="relative space-y-4">

              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  Final Payable Amount
                </span>
              </div>

              <div className="break-all font-mono text-3xl font-black tracking-tight text-emerald-950 dark:text-white min-[420px]:text-4xl">
                {formatMoney(successfulResult.finalPrice, currency)}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <TrendingDown className="h-3.5 w-3.5" />
                  {successfulResult.effectiveDiscountPercent}% off
                </span>

                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  You save {formatMoney(successfulResult.totalSavings, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">

            {/* Original Price */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <CircleDollarSign className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Original Price
                </span>
              </div>

              <div className="mt-2 break-all font-mono text-xl font-black text-slate-900 dark:text-slate-100">
                {formatMoney(successfulResult.originalPrice, currency)}
              </div>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Price before discounts
              </p>
            </div>

            {/* Total Savings */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
                <Tag className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Total Savings
                </span>
              </div>

              <div className="mt-2 break-all font-mono text-xl font-black text-amber-950 dark:text-amber-200">
                {formatMoney(successfulResult.totalSavings, currency)}
              </div>

              <p className="mt-1 text-xs text-amber-800 dark:text-amber-400">
                Amount deducted from original price
              </p>
            </div>

            {/* Effective Discount */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/40 min-[420px]:col-span-2">
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-400">
                <Percent className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  Effective Discount
                </span>
              </div>

              <div className="mt-2 font-mono text-2xl font-black text-sky-950 dark:text-sky-200">
                {successfulResult.effectiveDiscountPercent}%
              </div>

              <p className="mt-1 text-xs text-sky-800 dark:text-sky-400">
                Your total percentage savings compared with the original price.
              </p>
            </div>
          </div>

          {/* Price Comparison */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Price Comparison
              </h3>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                See how much of the original price you pay and save.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Original price
                </span>

                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {formatMoney(successfulResult.originalPrice, currency)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full w-full rounded-full bg-slate-400 dark:bg-slate-600" />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Final price
                </span>

                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                  {formatMoney(successfulResult.finalPrice, currency)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        successfulResult.originalPrice > 0
                          ? (successfulResult.finalPrice /
                              successfulResult.originalPrice) *
                              100
                          : 0,
                      ),
                    )}%`,
                  }}
                />
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                The bar represents the remaining price as a proportion of the
                original price.
              </p>
            </div>
          </div>

          {/* Stacked Discount Breakdown */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Discount Breakdown
              </h3>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Each discount is applied to the price remaining after the
                previous step.
              </p>
            </div>

            <div className="space-y-2">
              {successfulResult.steps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      Discount {step.stepNumber}
                    </span>

                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {step.ratePercent}% OFF
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Price before
                      </div>

                      <div className="mt-0.5 break-all font-mono text-sm font-bold text-slate-800 dark:text-slate-200">
                        {formatMoney(step.priceBefore, currency)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Savings
                      </div>

                      <div className="mt-0.5 break-all font-mono text-sm font-bold text-emerald-800 dark:text-emerald-300">
                        −{formatMoney(step.savingsAmount, currency)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Price after discount
                    </span>

                    <span className="break-all font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {formatMoney(step.priceAfter, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Final calculation
              </div>

              <div className="mt-1 break-all font-mono text-lg font-black text-emerald-950 dark:text-emerald-200">
                {formatMoney(successfulResult.finalPrice, currency)}
              </div>

              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                This is the amount remaining after all discounts have been
                applied.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function InfoIcon() {
  return (
    <span className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-400">
      <ChevronDown className="h-4 w-4 rotate-[-90deg]" />
    </span>
  );
}
