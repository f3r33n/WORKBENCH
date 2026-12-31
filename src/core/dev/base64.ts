
import type { OperationResult } from '../common/types';

// Tool 2: UTF-8 Safe Base64 Encoder / Decoder

export type Base64Mode = 'encode' | 'decode';

export interface Base64Options {
  mode: Base64Mode;
  urlSafe?: boolean;
}

export interface Base64Result {
  outputText: string;
  inputBytes: number;
  outputBytes: number;
  notice: string;
}

const BASE64_NOTICE =
  'Base64 is a reversible data encoding format, not encryption or cryptographic security.';

const STANDARD_BASE64_REGEX = /^[A-Za-z0-9+/]*={0,2}$/;
const URLSAFE_BASE64_REGEX = /^[A-Za-z0-9_-]*={0,2}$/;

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBinaryString(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  const chunks: string[] = [];

  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, i + CHUNK_SIZE);
    chunks.push(String.fromCharCode(...slice));
  }

  return chunks.join('');
}

function validateBase64(
  input: string,
  urlSafe: boolean,
): OperationResult<string> {
  const regex = urlSafe ? URLSAFE_BASE64_REGEX : STANDARD_BASE64_REGEX;

  if (!regex.test(input)) {
    return {
      ok: false,
      error: urlSafe
        ? 'Invalid Base64URL input: use only letters, digits, "-", "_", and optional trailing padding.'
        : 'Invalid Base64 input: use only letters, digits, "+", "/", and optional trailing padding.',
    };
  }

  const firstPaddingIndex = input.indexOf('=');
  const hasPadding = firstPaddingIndex !== -1;
  const dataLength = hasPadding ? firstPaddingIndex : input.length;
  const paddingLength = input.length - dataLength;

  if (hasPadding) {
    if (input.length % 4 !== 0) {
      return {
        ok: false,
        error: 'Malformed Base64 padding: padded Base64 length must be a multiple of 4.',
      };
    }

    const expectedPadding = (4 - (dataLength % 4)) % 4;

    if (
      expectedPadding === 0 ||
      expectedPadding !== paddingLength
    ) {
      return {
        ok: false,
        error: 'Malformed Base64 padding: padding must appear only at the end and match the encoded length.',
      };
    }
  } else if (!urlSafe && input.length % 4 !== 0) {
    return {
      ok: false,
      error: 'Malformed Base64 padding: standard Base64 length must be a multiple of 4.',
    };
  }

  const remainder = dataLength % 4;

  if (remainder === 1) {
    return {
      ok: false,
      error: 'Malformed Base64 length: a Base64 string cannot have length mod 4 equal to 1.',
    };
  }

  // Check unused trailing bits to reject non-canonical encodings.
  if (remainder === 2) {
    const lastChar = input[dataLength - 1] ?? '';

const normalizedLastChar =
  urlSafe && lastChar === '-'
    ? '+'
    : urlSafe && lastChar === '_'
      ? '/'
      : lastChar;

const lastValue = BASE64_ALPHABET.indexOf(normalizedLastChar);

    if (lastValue === -1 || (lastValue & 0b1111) !== 0) {
      return {
        ok: false,
        error: 'Malformed Base64 input: non-zero unused trailing bits.',
      };
    }
  } else if (remainder === 3) {
    const lastChar = input[dataLength - 1] ?? '';

const normalizedLastChar =
  urlSafe && lastChar === '-'
    ? '+'
    : urlSafe && lastChar === '_'
      ? '/'
      : lastChar;

const lastValue = BASE64_ALPHABET.indexOf(normalizedLastChar);

    if (lastValue === -1 || (lastValue & 0b11) !== 0) {
      return {
        ok: false,
        error: 'Malformed Base64 input: non-zero unused trailing bits.',
      };
    }
  }

  return {
    ok: true,
    data: input,
  };
}

export function encodeUtf8Base64(
  rawText: string,
  urlSafe = false,
): Base64Result {
  const bytes = new TextEncoder().encode(rawText);
  const binary = bytesToBinaryString(bytes);

  let encoded = btoa(binary);

  if (urlSafe) {
    encoded = encoded
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  return {
    outputText: encoded,
    inputBytes: bytes.length,
    outputBytes: encoded.length,
    notice: BASE64_NOTICE,
  };
}

export function decodeUtf8Base64(
  rawBase64: string,
  urlSafe = false,
): OperationResult<Base64Result> {
  const trimmed = rawBase64.replace(/\s+/g, '');

  if (trimmed === '') {
    return {
      ok: true,
      data: {
        outputText: '',
        inputBytes: 0,
        outputBytes: 0,
        notice: BASE64_NOTICE,
      },
    };
  }

  const validation = validateBase64(trimmed, urlSafe);

  if (!validation.ok) {
    return validation;
  }

  let standard = urlSafe
    ? trimmed.replace(/-/g, '+').replace(/_/g, '/')
    : trimmed;

  const remainder = standard.length % 4;

  if (remainder > 0) {
    standard += '='.repeat(4 - remainder);
  }

  let binary: string;

  try {
    binary = atob(standard);
  } catch {
    return {
      ok: false,
      error: 'Malformed Base64 input could not be decoded.',
    };
  }

  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  try {
    const decoded = new TextDecoder('utf-8', {
      fatal: true,
    }).decode(bytes);

    return {
      ok: true,
      data: {
        outputText: decoded,
        inputBytes: trimmed.length,
        outputBytes: bytes.length,
        notice: BASE64_NOTICE,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Decoded Base64 bytes do not form valid UTF-8 text.',
    };
  }
}

export function transformBase64(
  rawText: string,
  options: Base64Options,
): OperationResult<Base64Result> {
  if (options.mode === 'encode') {
    return {
      ok: true,
      data: encodeUtf8Base64(rawText, options.urlSafe ?? false),
    };
  }

  return decodeUtf8Base64(rawText, options.urlSafe ?? false);
}
