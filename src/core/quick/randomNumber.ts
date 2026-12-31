import type { OperationResult } from '../common/types';

// Quick Utility 3: Cryptographically Unbiased Random Number Generator

export const RANDOM_MAX_BATCH_SIZE = 100;
export const RANDOM_MAX_DECIMAL_PLACES = 10;

export type RandomNumberMode = 'integer' | 'decimal';

export interface RandomNumberOptions {
  min: number;
  max: number;
  mode: RandomNumberMode;
  decimalPlaces?: number;
  count: number;
}

export interface RandomNumberResult {
  values: string[];
  rangeDescription: string;
}

function getCryptoApi(): Crypto | null {
  const api = globalThis.crypto;
  if (!api || typeof api.getRandomValues !== 'function') {
    return null;
  }
  return api;
}

// Rejection sampling over 64-bit unsigned ints supports any JS safe integer range without modulo bias
function nextUnbiasedBigInt(cryptoApi: Crypto, range: bigint): bigint {
  if (range <= 1n) return 0n;
  const max64 = 1n << 64n;
  const limit = (max64 / range) * range;
  const buf = new Uint32Array(2);

  while (true) {
    cryptoApi.getRandomValues(buf);
    const value = (BigInt(buf[0]!) << 32n) | BigInt(buf[1]!);
    if (value < limit) {
      return value % range;
    }
  }
}

// Unbiased 53-bit uniform float in [0, 1) from Web Crypto
function nextUniformUnitFloat(cryptoApi: Crypto): number {
  const buf = new Uint32Array(2);
  cryptoApi.getRandomValues(buf);
  const hi = buf[0]! >>> 5; // 27 bits
  const lo = buf[1]! >>> 6; // 26 bits
  return (hi * 67_108_864 + lo) / 9_007_199_254_740_992; // 2^53
}
function formatDecimalValue(value: number, places: number): string {
  const normalized = Object.is(value, -0) ? 0 : value;

  // toFixed() switches to scientific notation for magnitudes >= 1e21.
  // Use Intl formatting to preserve the requested decimal places.
  if (Math.abs(normalized) >= 1e21) {
    return new Intl.NumberFormat('en-US', {
      useGrouping: false,
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    }).format(normalized);
  }

  const formatted = normalized.toFixed(places);

  return Number(formatted) === 0
    ? (0).toFixed(places)
    : formatted;
}
export function generateRandomNumbers(
  options: RandomNumberOptions,
): OperationResult<RandomNumberResult> {
  if (!Number.isFinite(options.min) || !Number.isFinite(options.max)) {
    return {
      ok: false,
      error: 'Minimum and maximum must be valid finite numbers.',
    };
  }

  if (options.min > options.max) {
    return {
      ok: false,
      error: 'Minimum value cannot be greater than maximum value.',
    };
  }

  if (
    !Number.isInteger(options.count) ||
    options.count < 1 ||
    options.count > RANDOM_MAX_BATCH_SIZE
  ) {
    return {
      ok: false,
      error: `Batch count must be a whole number between 1 and ${RANDOM_MAX_BATCH_SIZE}.`,
    };
  }
  if (options.mode !== 'integer' && options.mode !== 'decimal') {
    return {
      ok: false,
      error: 'Unsupported random number generation mode.',
    };
  }

  const cryptoApi = getCryptoApi();
  if (!cryptoApi) {
    return {
      ok: false,
      error: 'Web Crypto API (crypto.getRandomValues) is unavailable in this environment.',
    };
  }

  if (options.mode === 'integer') {
    if (!Number.isSafeInteger(options.min) || !Number.isSafeInteger(options.max)) {
      return {
        ok: false,
        error: 'In Integer mode, minimum and maximum must be safe whole integers.',
      };
    }

    const minBig = BigInt(options.min);
    const maxBig = BigInt(options.max);
    const range = maxBig - minBig + 1n;

    if (range > (1n << 63n)) {
      return {
        ok: false,
        error: 'Integer range span exceeds maximum supported 63-bit bound.',
      };
    }

    const values: string[] = [];

    try {
      for (let i = 0; i < options.count; i += 1) {
        const n = minBig + nextUnbiasedBigInt(cryptoApi, range);
        values.push(n.toString());
      }
    } catch {
      return {
        ok: false,
        error: 'Secure random number generation failed. Please try again.',
      };
    }

    return {
      ok: true,
      data: {
        values,
        rangeDescription: `Inclusive integer range [${options.min}, ${options.max}] using unbiased rejection sampling.`,
      },
    };
  }

  const places = options.decimalPlaces ?? 2;
  if (
    !Number.isInteger(places) ||
    places < 0 ||
    places > RANDOM_MAX_DECIMAL_PLACES
  ) {
    return {
      ok: false,
      error: `Decimal precision must be a whole number between 0 and ${RANDOM_MAX_DECIMAL_PLACES}.`,
    };
  }

  const values: string[] = [];
  const span = options.max - options.min;
  const spanOverflows = !Number.isFinite(span);
  const halfMin = options.min / 2;
  const halfSpan = options.max / 2 - halfMin;

  try {
    for (let i = 0; i < options.count; i += 1) {
      const unitRand = nextUniformUnitFloat(cryptoApi);

      const raw = spanOverflows
        ? 2 * (halfMin + unitRand * halfSpan)
        : options.min + unitRand * span;

      const clamped = Math.min(options.max, Math.max(options.min, raw));

      values.push(formatDecimalValue(clamped, places));
    }
  } catch {
    return {
      ok: false,
      error: 'Secure random number generation failed. Please try again.',
    };
  }

  return {
    ok: true,
    data: {
      values,
      rangeDescription: `Decimal range [${options.min}, ${options.max}] rounded to ${places} decimal place${places === 1 ? '' : 's'}.`,
    },
  };
}
