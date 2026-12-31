
import type { OperationResult } from '../common/types';

// Cryptographically Secure Password Generator & Strength Estimator

export const PASSWORD_MIN_LENGTH = 4;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_DEFAULT_LENGTH = 16;

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export type PasswordStrengthLevel = 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordStrengthEstimate {
  level: PasswordStrengthLevel;
  label: string;
  entropyBits: number;
  activePoolSize: number;
  characterClassesCount: number;
  disclaimer: string;
}

export interface GeneratedPasswordResult {
  password: string;
  length: number;
  strength: PasswordStrengthEstimate;
}

const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz';
const NUMBER_CHARS = '0123456789';
const SYMBOL_CHARS = '!@#$%^&*()-_=+[]{}:;,.<>?';

const AMBIGUOUS_SET = new Set(['0', 'O', '1', 'l', 'I']);

function filterAmbiguous(
  chars: string,
  excludeAmbiguous: boolean,
): string {
  if (!excludeAmbiguous) return chars;

  return [...chars]
    .filter((character) => !AMBIGUOUS_SET.has(character))
    .join('');
}

function getCryptoApi(): Crypto | null {
  try {
    const api = globalThis.crypto;

    if (!api || typeof api.getRandomValues !== 'function') {
      return null;
    }

    return api;
  } catch {
    return null;
  }
}

// Rejection-sampled unbiased integer in [0, upperExclusive - 1].
function nextUnbiasedInt(
  cryptoApi: Crypto,
  upperExclusive: number,
): number {
  if (!Number.isSafeInteger(upperExclusive) || upperExclusive < 1) {
    throw new RangeError('Invalid random integer range.');
  }

  if (upperExclusive === 1) return 0;

  const maxUint32 = 0x1_0000_0000;
  const limit =
    Math.floor(maxUint32 / upperExclusive) * upperExclusive;

  const buffer = new Uint32Array(1);

  while (true) {
    cryptoApi.getRandomValues(buffer);

    const value = buffer[0]!;

    if (value < limit) {
      return value % upperExclusive;
    }
  }
}

export function buildCharacterPools(
  options: PasswordOptions,
): string[] {
  const pools: string[] = [];

  if (options.uppercase) {
    pools.push(filterAmbiguous(UPPERCASE_CHARS, options.excludeAmbiguous));
  }

  if (options.lowercase) {
    pools.push(filterAmbiguous(LOWERCASE_CHARS, options.excludeAmbiguous));
  }

  if (options.numbers) {
    pools.push(filterAmbiguous(NUMBER_CHARS, options.excludeAmbiguous));
  }

  if (options.symbols) {
    pools.push(filterAmbiguous(SYMBOL_CHARS, options.excludeAmbiguous));
  }

  return pools.filter((pool) => pool.length > 0);
}

export function evaluatePasswordStrength(
  length: number,
  pools: string[],
): PasswordStrengthEstimate {
  const combinedPool = pools.join('');
  const activePoolSize = new Set(combinedPool).size;
  const characterClassesCount = pools.length;

  const entropyBits =
    activePoolSize > 1
      ? Math.round(length * Math.log2(activePoolSize))
      : 0;

  let level: PasswordStrengthLevel = 'weak';
  let label = 'Weak';

  if (entropyBits >= 80 && characterClassesCount >= 3) {
    level = 'strong';
    label = 'Strong';
  } else if (entropyBits >= 60 && characterClassesCount >= 2) {
    level = 'good';
    label = 'Good';
  } else if (entropyBits >= 40) {
    level = 'fair';
    label = 'Fair';
  }

  return {
    level,
    label,
    entropyBits,
    activePoolSize,
    characterClassesCount,
    disclaimer:
      'Approximate estimate based on length and character-pool size only; does not verify uniqueness against breached lists or guarantee security.',
  };
}

function validateOptions(
  options: PasswordOptions,
): string | null {
  if (!options || typeof options !== 'object') {
    return 'Invalid password configuration.';
  }

  if (
    !Number.isSafeInteger(options.length) ||
    options.length < PASSWORD_MIN_LENGTH ||
    options.length > PASSWORD_MAX_LENGTH
  ) {
    return `Password length must be a whole number between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`;
  }

  const booleanOptions = [
    options.uppercase,
    options.lowercase,
    options.numbers,
    options.symbols,
    options.excludeAmbiguous,
  ];

  if (booleanOptions.some((value) => typeof value !== 'boolean')) {
    return 'Password options must be valid boolean values.';
  }

  return null;
}

export function generateSecurePassword(
  options: PasswordOptions,
): OperationResult<GeneratedPasswordResult> {
  const validationError = validateOptions(options);

  if (validationError) {
    return {
      ok: false,
      error: validationError,
    };
  }

  const pools = buildCharacterPools(options);

  if (pools.length === 0) {
    return {
      ok: false,
      error:
        'Select at least one character set (uppercase, lowercase, numbers, or symbols).',
    };
  }

  if (options.length < pools.length) {
    return {
      ok: false,
      error: `Length (${options.length}) must be at least ${pools.length} to include one character from each selected set.`,
    };
  }

  const cryptoApi = getCryptoApi();

  if (!cryptoApi) {
    return {
      ok: false,
      error:
        'Web Crypto API (crypto.getRandomValues) is unavailable in this environment.',
    };
  }

  try {
    const combinedPool = pools.join('');
    const chars: string[] = [];

    // Guarantee at least one character from every selected character set.
    for (const pool of pools) {
      const index = nextUnbiasedInt(cryptoApi, pool.length);
      chars.push(pool[index]!);
    }

    // Fill remaining characters uniformly from the combined pool.
    while (chars.length < options.length) {
      const index = nextUnbiasedInt(cryptoApi, combinedPool.length);
      chars.push(combinedPool[index]!);
    }

    // Cryptographically unbiased Fisher-Yates shuffle.
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = nextUnbiasedInt(cryptoApi, i + 1);

      const temporary = chars[i]!;
      chars[i] = chars[j]!;
      chars[j] = temporary;
    }

    const password = chars.join('');

    return {
      ok: true,
      data: {
        password,
        length: password.length,
        strength: evaluatePasswordStrength(password.length, pools),
      },
    };
  } catch {
    return {
      ok: false,
      error:
        'Secure password generation failed. Please try again or check browser support.',
    };
  }
}
