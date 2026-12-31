import { describe, expect, it, vi } from 'vitest';
import {
  generateSecurePassword,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../../src/core/password';

describe('Cryptographically Secure Password Generator', () => {
  it('guarantees at least one character from every selected character set', () => {
    for (let run = 0; run < 40; run += 1) {
      const res = generateSecurePassword({
        length: 12,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: false,
      });

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      const pwd = res.data.password;
      expect(pwd).toHaveLength(12);
      expect(/[A-Z]/.test(pwd)).toBe(true);
      expect(/[a-z]/.test(pwd)).toBe(true);
      expect(/[0-9]/.test(pwd)).toBe(true);
      expect(/[^A-Za-z0-9]/.test(pwd)).toBe(true);
      expect(res.data.strength.disclaimer.toLowerCase()).toContain('approximate');
    }
  });

  it('excludes ambiguous characters (0, O, 1, l, I) when enabled', () => {
    const ambiguous = ['0', 'O', '1', 'l', 'I'];
    for (let run = 0; run < 30; run += 1) {
      const res = generateSecurePassword({
        length: 32,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: false,
        excludeAmbiguous: true,
      });

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      for (const ch of ambiguous) {
        expect(res.data.password).not.toContain(ch);
      }
    }
  });

  it('uses crypto.getRandomValues and never calls Math.random()', () => {
    const cryptoSpy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    const mathSpy = vi.spyOn(Math, 'random');

    try {
      const res = generateSecurePassword({
        length: 20,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: true,
      });

      expect(res.ok).toBe(true);
      expect(cryptoSpy).toHaveBeenCalled();
      expect(mathSpy).not.toHaveBeenCalled();
    } finally {
      cryptoSpy.mockRestore();
      mathSpy.mockRestore();
    }
  });

  it('validates length bounds and empty character-set configurations', () => {
    const tooShort = generateSecurePassword({
      length: PASSWORD_MIN_LENGTH - 1,
      uppercase: true,
      lowercase: true,
      numbers: false,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(tooShort.ok).toBe(false);

    const tooLong = generateSecurePassword({
      length: PASSWORD_MAX_LENGTH + 1,
      uppercase: true,
      lowercase: true,
      numbers: false,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(tooLong.ok).toBe(false);

    const nonInt = generateSecurePassword({
      length: 12.5,
      uppercase: true,
      lowercase: false,
      numbers: false,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(nonInt.ok).toBe(false);

    const noSets = generateSecurePassword({
      length: 16,
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(noSets.ok).toBe(false);
  });

  it('respects exact min and max length boundaries and single-set selection', () => {
    const minRes = generateSecurePassword({
      length: PASSWORD_MIN_LENGTH,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false,
    });
    expect(minRes.ok).toBe(true);
    if (minRes.ok) expect(minRes.data.password).toHaveLength(PASSWORD_MIN_LENGTH);

    const digitsOnly = generateSecurePassword({
      length: PASSWORD_MAX_LENGTH,
      uppercase: false,
      lowercase: false,
      numbers: true,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(digitsOnly.ok).toBe(true);
    if (digitsOnly.ok) {
      expect(digitsOnly.data.password).toHaveLength(PASSWORD_MAX_LENGTH);
      expect(/^\d+$/.test(digitsOnly.data.password)).toBe(true);
    }
  });

  it('uses rejection sampling to discard biased values near 2^32 and shuffles guaranteed characters across positions', () => {
    let calls = 0;
    const cryptoSpy = vi
      .spyOn(globalThis.crypto, 'getRandomValues')
      .mockImplementation((arr) => {
        const view = arr as Uint32Array;
        calls += 1;
        // First draw returns 0xFFFFFFFF (>= limit for any non-power-of-two pool like 26), forcing rejection
        view[0] = calls === 1 ? 0xffff_ffff : (calls * 7) >>> 0;
        return arr;
      });

    try {
      const res = generateSecurePassword({
        length: 8,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: false,
      });
      expect(res.ok).toBe(true);
      // 4 guaranteed picks + 4 fills + 7 Fisher-Yates swaps = 15 draws, +1 rejected = 16+
      expect(calls).toBeGreaterThanOrEqual(16);
    } finally {
      cryptoSpy.mockRestore();
    }

    // Verify guaranteed sets do not remain pinned to fixed slots
    const symbolPositions = new Set<number>();
    for (let i = 0; i < 40; i += 1) {
      const res = generateSecurePassword({
        length: 8,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: false,
      });
      if (res.ok) {
        const symIdx = [...res.data.password].findIndex((ch) => /[^A-Za-z0-9]/.test(ch));
        symbolPositions.add(symIdx);
      }
    }
    expect(symbolPositions.size).toBeGreaterThan(2);
  });
  it('returns a controlled error when Web Crypto throws', () => {
  const cryptoSpy = vi
    .spyOn(globalThis.crypto, 'getRandomValues')
    .mockImplementation(() => {
      throw new Error('Crypto unavailable');
    });

  try {
    const result = generateSecurePassword({
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('Secure password generation failed');
    }
  } finally {
    cryptoSpy.mockRestore();
  }
});

it('rejects invalid runtime character-set options', () => {
  const result = generateSecurePassword({
    length: 16,
    uppercase: 'yes',
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: false,
  } as never);

  expect(result.ok).toBe(false);
});

it('rejects invalid runtime password configuration', () => {
  const result = generateSecurePassword(null as never);

  expect(result.ok).toBe(false);
});
});
