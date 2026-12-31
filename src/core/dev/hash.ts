import type { OperationResult } from '../common/types';

// Tool 6: Web Crypto Hash Generator (SHA-256, SHA-384, SHA-512)

export type HashAlgorithm = 'SHA-256' | 'SHA-384' | 'SHA-512';

export interface HashResult {
  algorithm: HashAlgorithm;
  hexLower: string;
  hexUpper: string;
  byteLength: number;
  bitLength: number;
}

export async function generateCryptoHash(
  rawText: string,
  algorithm: HashAlgorithm,
): Promise<OperationResult<HashResult>> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    return {
      ok: false,
      error: 'Web Crypto API (crypto.subtle.digest) is unavailable in this browser context.',
    };
  }

  try {
    const inputBytes = new TextEncoder().encode(rawText);
    const digestBuffer = await subtle.digest(algorithm, inputBytes);
    const hashBytes = new Uint8Array(digestBuffer);

    let hexLower = '';
    for (const byte of hashBytes) {
      hexLower += byte.toString(16).padStart(2, '0');
    }

    return {
      ok: true,
      data: {
        algorithm,
        hexLower,
        hexUpper: hexLower.toUpperCase(),
        byteLength: hashBytes.length,
        bitLength: hashBytes.length * 8,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to compute digest.';
    return { ok: false, error: `Hash generation failed: ${msg}` };
  }
}
