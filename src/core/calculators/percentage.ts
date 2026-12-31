
import type { OperationResult } from '../common/types';

// Percentage Calculator — five calculation modes with explicit formula breakdown.

export type PercentageMode =
  | 'percent-of'
  | 'what-percent'
  | 'percent-increase'
  | 'percent-decrease'
  | 'percent-difference';

export interface PercentageInput {
  mode: PercentageMode;
  a: number;
  b: number;
}

export interface PercentageResult {
  mode: PercentageMode;
  primaryValue: number;
  primaryFormatted: string;
  unitSuffix: '' | '%';
  deltaValue?: number;
  formula: string;
  summary: string;
}

function cleanFloat(value: number): number {
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function calculationError(): OperationResult<PercentageResult> {
  return {
    ok: false,
    error: 'The result is too large to calculate safely. Try smaller values.',
  };
}

export function calculatePercentage(
  input: PercentageInput,
): OperationResult<PercentageResult> {
  const { mode, a, b } = input;

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return {
      ok: false,
      error: 'Enter valid finite numbers for both fields.',
    };
  }

  if (
    mode !== 'percent-of' &&
    mode !== 'what-percent' &&
    mode !== 'percent-increase' &&
    mode !== 'percent-decrease' &&
    mode !== 'percent-difference'
  ) {
    return {
      ok: false,
      error: 'Choose a valid percentage calculation mode.',
    };
  }

  switch (mode) {
    case 'percent-of': {
      const rawValue = (a / 100) * b;

      if (!Number.isFinite(rawValue)) return calculationError();

      const value = cleanFloat(rawValue);

      return {
        ok: true,
        data: {
          mode,
          primaryValue: value,
          primaryFormatted: String(value),
          unitSuffix: '',
          formula: `(${a} ÷ 100) × ${b} = ${value}`,
          summary: `${a}% of ${b} is ${value}.`,
        },
      };
    }

    case 'what-percent': {
      if (b === 0) {
        return {
          ok: false,
          error: 'The total/reference value (Y) cannot be zero when computing a percentage.',
        };
      }

      const rawPercentage = (a / b) * 100;

      if (!Number.isFinite(rawPercentage)) return calculationError();

      const percentage = cleanFloat(rawPercentage);

      return {
        ok: true,
        data: {
          mode,
          primaryValue: percentage,
          primaryFormatted: `${percentage}%`,
          unitSuffix: '%',
          formula: `(${a} ÷ ${b}) × 100 = ${percentage}%`,
          summary: `${a} is ${percentage}% of ${b}.`,
        },
      };
    }

    case 'percent-increase': {
      const rawDelta = a * (b / 100);
      const rawResult = a + rawDelta;

      if (!Number.isFinite(rawDelta) || !Number.isFinite(rawResult)) {
        return calculationError();
      }

      const delta = cleanFloat(rawDelta);
      const result = cleanFloat(rawResult);

      return {
        ok: true,
        data: {
          mode,
          primaryValue: result,
          primaryFormatted: String(result),
          unitSuffix: '',
          deltaValue: delta,
          formula: `${a} + (${a} × ${b} ÷ 100) = ${a} + ${delta} = ${result}`,
          summary: `Increasing ${a} by ${b}% gives ${result} (+${delta}).`,
        },
      };
    }

    case 'percent-decrease': {
      const rawDelta = a * (b / 100);
      const rawResult = a - rawDelta;

      if (!Number.isFinite(rawDelta) || !Number.isFinite(rawResult)) {
        return calculationError();
      }

      const delta = cleanFloat(rawDelta);
      const result = cleanFloat(rawResult);

      return {
        ok: true,
        data: {
          mode,
          primaryValue: result,
          primaryFormatted: String(result),
          unitSuffix: '',
          deltaValue: delta,
          formula: `${a} − (${a} × ${b} ÷ 100) = ${a} − ${delta} = ${result}`,
          summary: `Decreasing ${a} by ${b}% gives ${result} (−${delta}).`,
        },
      };
    }

    case 'percent-difference': {
      const scale = Math.max(Math.abs(a), Math.abs(b));

      if (scale === 0) {
        return {
          ok: true,
          data: {
            mode,
            primaryValue: 0,
            primaryFormatted: '0%',
            unitSuffix: '%',
            formula: '|0 − 0| ÷ ((|0| + |0|) ÷ 2) × 100 = 0%',
            summary: 'Both values are 0, so the percentage difference is 0%.',
          },
        };
      }

      // Normalize first to avoid overflow when adding or subtracting
      // very large finite values.
      const normalizedA = a / scale;
      const normalizedB = b / scale;
      const normalizedAverage =
        (Math.abs(normalizedA) + Math.abs(normalizedB)) / 2;

      const rawPercentage =
        (Math.abs(normalizedA - normalizedB) / normalizedAverage) * 100;

      if (!Number.isFinite(rawPercentage)) return calculationError();

      const percentage = cleanFloat(rawPercentage);
      const rawDifference = Math.abs(a - b);

      const data: PercentageResult = {
        mode,
        primaryValue: percentage,
        primaryFormatted: `${percentage}%`,
        unitSuffix: '%',
        formula: `(|${a} − ${b}| ÷ ((|${a}| + |${b}|) ÷ 2)) × 100 = ${percentage}%`,
        summary: `Percentage difference between ${a} and ${b} is ${percentage}%.`,
      };

      // The percentage may be representable even when the absolute
      // difference is too large for JavaScript's number range.
      if (Number.isFinite(rawDifference)) {
        data.deltaValue = cleanFloat(rawDifference);
        data.summary += ` (absolute difference ${data.deltaValue}).`;
      }

      return {
        ok: true,
        data,
      };
    }
  }
}
