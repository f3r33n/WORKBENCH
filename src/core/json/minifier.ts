
import type { OperationResult } from '../common/types';
import { parseJsonStrict } from './parser';

// Tool 2: JSON Minifier

export interface JsonMinifyResult {
  minifiedText: string;
  originalBytes: number;
  minifiedBytes: number;
  savedBytes: number;
  reductionPercent: number;
}

/**
 * Calculates UTF-8 byte length without allocating an encoded Uint8Array.
 * Matches TextEncoder behaviour, including replacement of unpaired surrogates.
 */
function utf8ByteLength(text: string): number {
  let byteLength = 0;

  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);

    if (code <= 0x7f) {
      byteLength += 1;
    } else if (code <= 0x7ff) {
      byteLength += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const nextCode = text.charCodeAt(i + 1);

      if (nextCode >= 0xdc00 && nextCode <= 0xdfff) {
        byteLength += 4;
        i += 1;
      } else {
        byteLength += 3;
      }
    } else {
      // Includes ordinary three-byte characters and unpaired low surrogates.
      byteLength += 3;
    }
  }

  return byteLength;
}

export function minifyJsonText(rawText: string): OperationResult<JsonMinifyResult> {
  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.errorInfo.message,
      details: parsed.errorInfo.hints,
    };
  }

  // JSON.stringify preserves string whitespace, types, and property order.
  const minifiedText = JSON.stringify(parsed.value);

  const originalBytes = utf8ByteLength(rawText);
  const minifiedBytes = utf8ByteLength(minifiedText);
  const savedBytes = Math.max(0, originalBytes - minifiedBytes);

  const reductionPercent =
    originalBytes > 0 ? Number(((savedBytes / originalBytes) * 100).toFixed(1)) : 0;

  return {
    ok: true,
    data: {
      minifiedText,
      originalBytes,
      minifiedBytes,
      savedBytes,
      reductionPercent,
    },
  };
}
