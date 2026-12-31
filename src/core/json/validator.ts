
import { getJsonValueType, parseJsonStrict } from './parser';
import type { JsonSyntaxErrorInfo, JsonValueType } from './types';

// Tool 3: JSON Syntax Validator

export interface JsonValidationReport {
  status: 'empty' | 'valid' | 'invalid';
  message: string;
  errorInfo?: JsonSyntaxErrorInfo;
  formattedPreview?: string;
  previewNotice?: string;
  stats?: {
    rootType: JsonValueType;
    byteSize: number;
    lineCount: number;
  };
}

const MAX_FORMATTED_PREVIEW_INPUT_LENGTH = 128 * 1024;

/**
 * Calculates UTF-8 byte length without allocating an encoded Uint8Array.
 * Matches TextEncoder behaviour for valid and unpaired surrogate characters.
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
      byteLength += 3;
    }
  }

  return byteLength;
}

function countLines(text: string): number {
  let lineCount = 1;

  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) {
      lineCount += 1;
    }
  }

  return lineCount;
}

export function validateJsonSyntax(rawText: string): JsonValidationReport {
  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    if (parsed.isEmpty) {
      return {
        status: 'empty',
        message: 'Provide JSON text or upload a .json file to validate its syntax.',
      };
    }

    return {
      status: 'invalid',
      message: parsed.errorInfo.message,
      errorInfo: parsed.errorInfo,
    };
  }

  const byteSize = utf8ByteLength(rawText);
  let formattedPreview: string | undefined;
  let previewNotice: string | undefined;

  if (rawText.length <= MAX_FORMATTED_PREVIEW_INPUT_LENGTH) {
    formattedPreview = JSON.stringify(parsed.value, null, 2);
  } else {
    previewNotice =
      'JSON is valid, but the formatted preview was omitted because the input is large. This avoids creating another large copy of the data.';
  }

  return {
    status: 'valid',
    message: 'Valid JSON syntax (RFC 8259).',
    formattedPreview,
    previewNotice,
    stats: {
      rootType: getJsonValueType(parsed.value),
      byteSize,
      lineCount: countLines(formattedPreview ?? rawText),
    },
  };
}
