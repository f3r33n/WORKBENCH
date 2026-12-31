import { describe, expect, it, vi } from 'vitest';
import {
  convertDateStringToTimestamp,
  convertUnixTimestampToDate,
  generateRandomNumbers,
  type RandomNumberMode,
} from '../../../src/core/quick';

describe('Random Number Generator', () => {
  it('respects inclusive integer bounds including negative and single-value ranges without Math.random()', () => {
    const mathSpy = vi.spyOn(Math, 'random');

    try {
      const negBatch = generateRandomNumbers({
        min: -10,
        max: -5,
        mode: 'integer',
        count: 40,
      });
      expect(negBatch.ok).toBe(true);
      if (!negBatch.ok) return;

      expect(negBatch.data.values).toHaveLength(40);
      for (const raw of negBatch.data.values) {
        const val = Number(raw);
        expect(Number.isInteger(val)).toBe(true);
        expect(val).toBeGreaterThanOrEqual(-10);
        expect(val).toBeLessThanOrEqual(-5);
      }

      const exact = generateRandomNumbers({
        min: 7,
        max: 7,
        mode: 'integer',
        count: 5,
      });
      expect(exact.ok).toBe(true);
      if (exact.ok) {
        expect(exact.data.values).toEqual(['7', '7', '7', '7', '7']);
      }

      expect(mathSpy).not.toHaveBeenCalled();
    } finally {
      mathSpy.mockRestore();
    }
  });

  it('supports decimal generation with configurable precision and validates invalid ranges', () => {
    const dec = generateRandomNumbers({
      min: -2.5,
      max: 2.5,
      mode: 'decimal',
      decimalPlaces: 3,
      count: 25,
    });
    expect(dec.ok).toBe(true);
    if (dec.ok) {
      for (const raw of dec.data.values) {
        expect(/^-?\d+\.\d{3}$/.test(raw)).toBe(true);
        const val = Number(raw);
        expect(val).toBeGreaterThanOrEqual(-2.5);
        expect(val).toBeLessThanOrEqual(2.5);
      }
    }

    expect(
      generateRandomNumbers({ min: 10, max: 5, mode: 'integer', count: 1 }).ok,
    ).toBe(false);
    expect(
      generateRandomNumbers({ min: 1.5, max: 5, mode: 'integer', count: 1 }).ok,
    ).toBe(false);
    expect(
      generateRandomNumbers({ min: 0, max: 10, mode: 'integer', count: 0 }).ok,
    ).toBe(false);
  });

  it('preserves exact precision near safe-integer limits and avoids NaN on overflowing decimal spans', () => {
    const highMin = Number.MAX_SAFE_INTEGER - 2;
    const highMax = Number.MAX_SAFE_INTEGER;
    const highRes = generateRandomNumbers({
      min: highMin,
      max: highMax,
      mode: 'integer',
      count: 15,
    });
    expect(highRes.ok).toBe(true);
    if (highRes.ok) {
      for (const raw of highRes.data.values) {
        const big = BigInt(raw);
        expect(big >= BigInt(highMin) && big <= BigInt(highMax)).toBe(true);
      }
    }

    // Force u = 0 to ensure -1e308..1e308 span overflow does not compute 0 * Infinity = NaN
    const zeroSpy = vi
      .spyOn(globalThis.crypto, 'getRandomValues')
      .mockImplementation((arr) => {
        (arr as Uint32Array).fill(0);
        return arr;
      });
    try {
      const extremeDec = generateRandomNumbers({
        min: -1e308,
        max: 1e308,
        mode: 'decimal',
        decimalPlaces: 2,
        count: 2,
      });
      expect(extremeDec.ok).toBe(true);
      if (extremeDec.ok) {
        for (const raw of extremeDec.data.values) {
          expect(raw).not.toContain('NaN');
        }
      }
    } finally {
      zeroSpy.mockRestore();
    }
  });
    it('returns a controlled error when Web Crypto is unavailable', () => {
    const originalCrypto = globalThis.crypto;

    vi.stubGlobal('crypto', undefined);

    try {
      const result = generateRandomNumbers({
        min: 1,
        max: 10,
        mode: 'integer',
        count: 5,
      });

      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error).toContain('Web Crypto API');
      }
    } finally {
      vi.stubGlobal('crypto', originalCrypto);
    }
  });

  it('returns a controlled error when Web Crypto generation throws', () => {
    const cryptoSpy = vi
      .spyOn(globalThis.crypto, 'getRandomValues')
      .mockImplementation(() => {
        throw new Error('Crypto failure');
      });

    try {
      const result = generateRandomNumbers({
        min: 1,
        max: 100,
        mode: 'integer',
        count: 5,
      });

      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error).toContain('Secure random number generation failed');
      }
    } finally {
      cryptoSpy.mockRestore();
    }
  });

  it('formats extremely large decimal values without scientific notation', () => {
    const zeroSpy = vi
      .spyOn(globalThis.crypto, 'getRandomValues')
      .mockImplementation((array) => {
        (array as Uint32Array).fill(0);
        return array;
      });

    try {
      const result = generateRandomNumbers({
        min: -1e308,
        max: 1e308,
        mode: 'decimal',
        decimalPlaces: 2,
        count: 2,
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        for (const value of result.data.values) {
          expect(value).toMatch(/^-?\d+\.00$/);
          expect(Number.isFinite(Number(value))).toBe(true);
        }
      }
    } finally {
      zeroSpy.mockRestore();
    }
  });

  it('rejects unsupported generation modes at runtime', () => {
    const result = generateRandomNumbers({
      min: 1,
      max: 10,
      mode: 'unsupported' as RandomNumberMode,
      count: 5,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('Unsupported');
    }
  });
});

describe('Timestamp Converter', () => {
  it('converts Unix seconds, milliseconds, zero, and pre-1970 timestamps accurately', () => {
    const epoch = convertUnixTimestampToDate('0', 'seconds');
    expect(epoch.ok).toBe(true);
    if (epoch.ok) {
      expect(epoch.data.iso8601Utc).toBe('1970-01-01T00:00:00.000Z');
      expect(epoch.data.unixSeconds).toBe(0);
      expect(epoch.data.unixMilliseconds).toBe(0);
    }

    const pre1970 = convertUnixTimestampToDate('-86400', 'seconds');
    expect(pre1970.ok).toBe(true);
    if (pre1970.ok) {
      expect(pre1970.data.iso8601Utc).toBe('1969-12-31T00:00:00.000Z');
      expect(pre1970.data.unixMilliseconds).toBe(-86_400_000);
    }

    const secVal = convertUnixTimestampToDate('1700000000', 'seconds');
    const msVal = convertUnixTimestampToDate('1700000000500', 'milliseconds');
    expect(secVal.ok).toBe(true);
    expect(msVal.ok).toBe(true);
    if (secVal.ok && msVal.ok) {
      expect(secVal.data.iso8601Utc).toBe('2023-11-14T22:13:20.000Z');
      expect(msVal.data.iso8601Utc).toBe('2023-11-14T22:13:20.500Z');
      expect(secVal.data.unitWarning).toBeNull();
      expect(msVal.data.unitWarning).toBeNull();
    }

    // Signals unusual magnitude for selected unit without silently overriding user choice
    const suspicious = convertUnixTimestampToDate('1700000000000', 'seconds');
    expect(suspicious.ok).toBe(true);
    if (suspicious.ok) {
      expect(suspicious.data.unitWarning).not.toBeNull();
    }
  });

  it('converts ISO 8601 dates to timestamps and rejects malformed or impossible calendar dates', () => {
    const iso = convertDateStringToTimestamp('2026-12-09T14:30:00Z');
    expect(iso.ok).toBe(true);
    if (iso.ok) {
      expect(iso.data.iso8601Utc).toBe('2026-12-09T14:30:00.000Z');
      expect(iso.data.unixSeconds).toBe(1796826600);
      expect(iso.data.unixMilliseconds).toBe(1796826600000);
      expect(iso.data.localReadable.length).toBeGreaterThan(0);
    }

    expect(convertUnixTimestampToDate('', 'seconds').ok).toBe(false);
    expect(convertUnixTimestampToDate('not-a-number', 'seconds').ok).toBe(false);
    expect(convertUnixTimestampToDate('99999999999999999', 'milliseconds').ok).toBe(
      false,
    );
    expect(convertDateStringToTimestamp('2026-02-30', 'utc').ok).toBe(false);
    expect(convertDateStringToTimestamp('invalid-date', 'utc').ok).toBe(false);
    expect(convertDateStringToTimestamp('10', 'utc').ok).toBe(false);
  });

  it('handles fractional timestamps, avoids negative zero unixSeconds, and preserves pre-100 AD years', () => {
    const fracSec = convertUnixTimestampToDate('1700000000.25', 'seconds');
    expect(fracSec.ok).toBe(true);
    if (fracSec.ok) {
      expect(fracSec.data.iso8601Utc).toBe('2023-11-14T22:13:20.250Z');
    }

    const negSubSec = convertUnixTimestampToDate('-500', 'milliseconds');
    expect(negSubSec.ok).toBe(true);
    if (negSubSec.ok) {
      expect(negSubSec.data.iso8601Utc).toBe('1969-12-31T23:59:59.500Z');
      expect(Object.is(negSubSec.data.unixSeconds, 0)).toBe(true);
    }

    const ancientDate = convertDateStringToTimestamp('0050-05-01', 'utc');
    expect(ancientDate.ok).toBe(true);
    if (ancientDate.ok) {
      expect(ancientDate.data.iso8601Utc.startsWith('0050-05-01')).toBe(true);
    }

    const preEpochIso = convertDateStringToTimestamp('1969-12-31T23:59:59Z');
    expect(preEpochIso.ok).toBe(true);
    if (preEpochIso.ok) {
      expect(preEpochIso.data.unixSeconds).toBe(-1);
    }
  });
    it('correctly parses timezone-naive datetime strings with optional seconds and milliseconds', () => {
    const fullDate = convertDateStringToTimestamp(
      '2026-12-09T14:30:45.125',
      'utc',
    );

    expect(fullDate.ok).toBe(true);

    if (fullDate.ok) {
      expect(fullDate.data.iso8601Utc).toBe('2026-12-09T14:30:45.125Z');
    }

    const withoutSeconds = convertDateStringToTimestamp(
      '2026-12-09 14:30',
      'utc',
    );

    expect(withoutSeconds.ok).toBe(true);

    if (withoutSeconds.ok) {
      expect(withoutSeconds.data.iso8601Utc).toBe('2026-12-09T14:30:00.000Z');
    }
  });

  it('rejects impossible calendar dates in ISO datetime strings', () => {
    expect(
      convertDateStringToTimestamp('2026-02-30T14:30:00Z').ok,
    ).toBe(false);

    expect(
      convertDateStringToTimestamp('2026-04-31T14:30:00+05:30').ok,
    ).toBe(false);

    expect(
      convertDateStringToTimestamp('2026-13-01T14:30:00Z').ok,
    ).toBe(false);
  });

  it('correctly converts explicit timezone offsets to UTC', () => {
    const result = convertDateStringToTimestamp(
      '2026-12-09T14:30:00+05:30',
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.iso8601Utc).toBe('2026-12-09T09:00:00.000Z');
    }
  });

  it('rejects invalid timezone-naive datetime components', () => {
    expect(
      convertDateStringToTimestamp('2026-12-09T25:30:00', 'utc').ok,
    ).toBe(false);

    expect(
      convertDateStringToTimestamp('2026-12-09T14:70:00', 'utc').ok,
    ).toBe(false);

    expect(
      convertDateStringToTimestamp('2026-02-30T14:30:00', 'utc').ok,
    ).toBe(false);
  });
});
