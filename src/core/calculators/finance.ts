import type { OperationResult } from '../common/types';

// Discount, Tip, and GST Calculators

function roundMoney(n: number): number {
  const val = Math.round((n + Number.EPSILON) * 100) / 100;
  return val === 0 ? 0 : val;
}

function roundPercent(n: number): number {
  const val = Math.round((n + Number.EPSILON) * 100) / 100;
  return val === 0 ? 0 : val;
}

// 1. Discount Calculator (Single & Sequential Multi-Discount Support)

export interface DiscountStep {
  stepNumber: number;
  ratePercent: number;
  priceBefore: number;
  savingsAmount: number;
  priceAfter: number;
}

export interface DiscountInput {
  originalPrice: number;
  discountPercents: number[];
}

export interface DiscountResult {
  originalPrice: number;
  finalPrice: number;
  totalSavings: number;
  effectiveDiscountPercent: number;
  steps: DiscountStep[];
}

export function calculateDiscount(
  input: DiscountInput,
): OperationResult<DiscountResult> {
  if (!Number.isFinite(input.originalPrice) || input.originalPrice < 0) {
    return {
      ok: false,
      error: 'Original price must be a finite number greater than or equal to 0.',
    };
  }

  if (input.discountPercents.length === 0) {
    return {
      ok: false,
      error: 'Provide at least one discount percentage.',
    };
  }

  for (const rate of input.discountPercents) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      return {
        ok: false,
        error: 'Each discount percentage must be between 0% and 100%.',
      };
    }
  }

  let runningPrice = input.originalPrice;
  const steps: DiscountStep[] = [];

  input.discountPercents.forEach((rate, index) => {
    const priceBefore = roundMoney(runningPrice);
    const nextPrice = runningPrice * (1 - rate / 100);
    const priceAfter = roundMoney(nextPrice);
    const savingsAmount = roundMoney(priceBefore - priceAfter);
    steps.push({
      stepNumber: index + 1,
      ratePercent: rate,
      priceBefore,
      savingsAmount,
      priceAfter,
    });
    runningPrice = nextPrice;
  });

  const roundedOriginal = roundMoney(input.originalPrice);
  const finalPrice = roundMoney(runningPrice);
  const totalSavings = roundMoney(roundedOriginal - finalPrice);
  const effectiveDiscountPercent =
    input.originalPrice > 0
      ? roundPercent(((input.originalPrice - runningPrice) / input.originalPrice) * 100)
      : 0;

  return {
    ok: true,
    data: {
      originalPrice: roundedOriginal,
      finalPrice,
      totalSavings,
      effectiveDiscountPercent,
      steps,
    },
  };
}

// 2. Tip & Bill Split Calculator

export interface TipInput {
  billAmount: number;
  tipPercent: number;
  splitCount: number;
}

export interface TipResult {
  billAmount: number;
  tipAmount: number;
  totalBill: number;
  splitCount: number;
  tipPerPerson: number;
  totalPerPerson: number;
}


export function calculateTip(input: TipInput): OperationResult<TipResult> {
  if (!Number.isFinite(input.billAmount) || input.billAmount < 0) {
    return {
      ok: false,
      error: 'Bill amount must be a finite number greater than or equal to 0.',
    };
  }

  if (!Number.isFinite(input.tipPercent) || input.tipPercent < 0) {
    return {
      ok: false,
      error: 'Tip percentage must be a finite number greater than or equal to 0%.',
    };
  }

  if (
    !Number.isInteger(input.splitCount) ||
    input.splitCount < 1 ||
    input.splitCount > 1000
  ) {
    return {
      ok: false,
      error: 'Number of people must be a whole number between 1 and 1,000.',
    };
  }

  const rawTip = input.billAmount * (input.tipPercent / 100);
  const rawTotal = input.billAmount + rawTip;

  if (!Number.isFinite(rawTip) || !Number.isFinite(rawTotal)) {
    return {
      ok: false,
      error: 'Calculated tip or bill exceeds the supported numeric range.',
    };
  }

  const roundedBill = roundMoney(input.billAmount);
  const roundedTip = roundMoney(rawTip);
  const roundedTotal = roundMoney(rawTotal);
  const roundedTipPerPerson = roundMoney(rawTip / input.splitCount);
  const roundedTotalPerPerson = roundMoney(rawTotal / input.splitCount);

  const results = [
    roundedBill,
    roundedTip,
    roundedTotal,
    roundedTipPerPerson,
    roundedTotalPerPerson,
  ];

  if (!results.every(Number.isFinite)) {
    return {
      ok: false,
      error: 'Calculated amounts exceed the supported numeric range.',
    };
  }

  return {
    ok: true,
    data: {
      billAmount: roundedBill,
      tipAmount: roundedTip,
      totalBill: roundedTotal,
      splitCount: input.splitCount,
      tipPerPerson: roundedTipPerPerson,
      totalPerPerson: roundedTotalPerPerson,
    },
  };
}


// 3. GST Calculator (Exclusive Add GST & Inclusive Remove GST, Indian Slabs)

export const COMMON_INDIAN_GST_RATES = [5, 12, 18, 28] as const;

export type GstMode = 'exclusive' | 'inclusive';

export interface GstInput {
  amount: number;
  gstRatePercent: number;
  mode: GstMode;
}

export interface GstResult {
  mode: GstMode;
  gstRatePercent: number;
  baseAmount: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  finalAmount: number;
}


export function calculateGst(input: GstInput): OperationResult<GstResult> {
  if (!Number.isFinite(input.amount) || input.amount < 0) {
    return {
      ok: false,
      error: 'Amount must be a finite number greater than or equal to 0.',
    };
  }

  if (
    !Number.isFinite(input.gstRatePercent) ||
    input.gstRatePercent < 0 ||
    input.gstRatePercent > 500
  ) {
    return {
      ok: false,
      error: 'GST percentage must be between 0% and 500%.',
    };
  }

  if (input.mode !== 'exclusive' && input.mode !== 'inclusive') {
    return {
      ok: false,
      error: 'Invalid tax calculation mode.',
    };
  }

  if (input.mode === 'exclusive') {
    const rawGst = input.amount * (input.gstRatePercent / 100);
    const rawFinal = input.amount + rawGst;

    if (!Number.isFinite(rawGst) || !Number.isFinite(rawFinal)) {
      return {
        ok: false,
        error: 'Calculated tax amount exceeds the supported numeric range.',
      };
    }

    return {
      ok: true,
      data: {
        mode: input.mode,
        gstRatePercent: input.gstRatePercent,
        baseAmount: roundMoney(input.amount),
        gstAmount: roundMoney(rawGst),
        cgstAmount: roundMoney(rawGst / 2),
        sgstAmount: roundMoney(rawGst / 2),
        finalAmount: roundMoney(rawFinal),
      },
    };
  }

  const divisor = 1 + input.gstRatePercent / 100;
  const rawBase = input.amount / divisor;
  const rawGst = input.amount - rawBase;

  if (
    !Number.isFinite(rawBase) ||
    !Number.isFinite(rawGst)
  ) {
    return {
      ok: false,
      error: 'Calculated tax amount exceeds the supported numeric range.',
    };
  }

  return {
    ok: true,
    data: {
      mode: input.mode,
      gstRatePercent: input.gstRatePercent,
      baseAmount: roundMoney(rawBase),
      gstAmount: roundMoney(rawGst),
      cgstAmount: roundMoney(rawGst / 2),
      sgstAmount: roundMoney(rawGst / 2),
      finalAmount: roundMoney(input.amount),
    },
  };
}
