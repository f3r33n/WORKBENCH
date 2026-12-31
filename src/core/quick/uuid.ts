import type { OperationResult } from '../common/types';

// Quick Utility 1: RFC 4122 UUID v4 Generator (Native randomUUID + Secure Fallback)

export const UUID_MAX_BATCH_SIZE = 100;

export interface UuidBatchOptions {
  count: number;
  uppercase?: boolean;
  forceFallback?: boolean;
}

export interface UuidBatchResult {
  uuids: string[];
  methodUsed: 'crypto.randomUUID' | 'crypto.getRandomValues-fallback';
}

export function generateUuidV4Fallback(cryptoApi: Crypto): string {
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);

  // Set RFC 4122 version 4 (0100xxxx) and variant 10xxxxxx
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex: string[] = [];
  for (const b of bytes) {
    hex.push(b.toString(16).padStart(2, '0'));
  }

  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

export function generateUuidBatch(
  options: UuidBatchOptions,
): OperationResult<UuidBatchResult> {
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > UUID_MAX_BATCH_SIZE) {
    return {
      ok: false,
      error: `Batch size must be a whole number between 1 and ${UUID_MAX_BATCH_SIZE}.`,
    };
  }

  const cryptoApi = globalThis.crypto;
  if (!cryptoApi) {
    return {
      ok: false,
      error: 'Web Crypto API is unavailable in this environment.',
    };
  }

  const canUseRandomUuid =
    !options.forceFallback && typeof cryptoApi.randomUUID === 'function';

  if (!canUseRandomUuid && typeof cryptoApi.getRandomValues !== 'function') {
    return {
      ok: false,
      error: 'Neither crypto.randomUUID nor crypto.getRandomValues is available.',
    };
  }

    const uuids: string[] = [];

  try {
    for (let i = 0; i < options.count; i += 1) {
      const raw = canUseRandomUuid
        ? cryptoApi.randomUUID()
        : generateUuidV4Fallback(cryptoApi);

      uuids.push(options.uppercase ? raw.toUpperCase() : raw.toLowerCase());
    }
  } catch {
    return {
      ok: false,
      error: 'Secure UUID generation failed. Please try again.',
    };
  }
  return {
    ok: true,
    data: {
      uuids,
      methodUsed: canUseRandomUuid
        ? 'crypto.randomUUID'
        : 'crypto.getRandomValues-fallback',
    },
  };
}
