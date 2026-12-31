
import type { OperationResult } from '../common/types';

// Standard Roman Numeral Converter & Strict Validator (1..3999)

export const ROMAN_MIN = 1;
export const ROMAN_MAX = 3999;
export const ROMAN_MAX_INPUT_LENGTH = 256;
export const ROMAN_MAX_LENGTH = 15;

const ROMAN_PAIRS: ReadonlyArray<readonly [number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

const ROMAN_VALUE_MAP: Readonly<Record<string, number>> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

export function numberToRomanNumeral(
  rawInput: string | number,
): OperationResult<string> {
  let num: number;

  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();

    if (!trimmed) {
      return {
        ok: false,
        error: 'Enter a whole number between 1 and 3999.',
      };
    }

    if (trimmed.length > ROMAN_MAX_INPUT_LENGTH) {
      return {
        ok: false,
        error: `Input cannot exceed ${ROMAN_MAX_INPUT_LENGTH} characters.`,
      };
    }

    if (!/^[+-]?\d+$/.test(trimmed)) {
      return {
        ok: false,
        error:
          'Standard Roman numerals represent whole integers only (no decimals or letters).',
      };
    }

    num = Number(trimmed);
  } else if (typeof rawInput === 'number') {
    num = rawInput;
  } else {
    return {
      ok: false,
      error: 'Input must be a number or numeric text.',
    };
  }

  if (!Number.isSafeInteger(num) || num < ROMAN_MIN || num > ROMAN_MAX) {
    return {
      ok: false,
      error: `Standard Roman numerals support integers from ${ROMAN_MIN} to ${ROMAN_MAX}.`,
    };
  }

  let remaining = num;
  let result = '';

  for (const [value, symbol] of ROMAN_PAIRS) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }

  return { ok: true, data: result };
}

export function romanNumeralToNumber(
  rawRoman: string,
): OperationResult<{
  value: number;
  normalizedRoman: string;
}> {
  if (typeof rawRoman !== 'string') {
    return {
      ok: false,
      error: 'Roman numeral input must be text.',
    };
  }

  if (rawRoman.length > ROMAN_MAX_INPUT_LENGTH) {
    return {
      ok: false,
      error: `Input cannot exceed ${ROMAN_MAX_INPUT_LENGTH} characters.`,
    };
  }

  const normalized = rawRoman.trim().toUpperCase();

  if (!normalized) {
    return {
      ok: false,
      error: 'Enter a Roman numeral (e.g. XIV, MCMXCIV).',
    };
  }

  if (normalized.length > ROMAN_MAX_LENGTH) {
    return {
      ok: false,
      error: `Standard Roman numerals in this converter cannot exceed ${ROMAN_MAX_LENGTH} symbols.`,
    };
  }

  const badCharMatch = /[^IVXLCDM]/.exec(normalized);

  if (badCharMatch) {
    return {
      ok: false,
      error: `Invalid character "${badCharMatch[0]}" in Roman numeral. Allowed symbols are I, V, X, L, C, D, and M.`,
    };
  }

  if (/(IIII|XXXX|CCCC|MMMM)/.test(normalized)) {
    return {
      ok: false,
      error:
        'Invalid repetition: I, X, C, and M cannot repeat more than 3 times consecutively.',
    };
  }

  if (/(VV|LL|DD)/.test(normalized)) {
    return {
      ok: false,
      error: 'Invalid repetition: V, L, and D can never repeat consecutively.',
    };
  }

  let total = 0;

  for (let i = 0; i < normalized.length; i += 1) {
    const current = ROMAN_VALUE_MAP[normalized[i]!] ?? 0;
    const next =
      i + 1 < normalized.length
        ? ROMAN_VALUE_MAP[normalized[i + 1]!] ?? 0
        : 0;

    total += current < next ? -current : current;
  }

  // Canonical round-trip validation rejects illegal subtractive combinations.
  const canonical = numberToRomanNumeral(total);

  if (!canonical.ok || canonical.data !== normalized) {
    const suggestion = canonical.ok
      ? ` Standard form for ${total} is "${canonical.data}".`
      : '';

    return {
      ok: false,
      error:
        `"${normalized}" is not a valid standard Roman numeral combination (only I before V/X, X before L/C, and C before D/M may subtract).${suggestion}`,
    };
  }

  return {
    ok: true,
    data: {
      value: total,
      normalizedRoman: normalized,
    },
  };
}
