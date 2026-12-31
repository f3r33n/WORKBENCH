import type { OperationResult } from '../common/types';

// Tool 1: URL Component & Full-URL Encoder / Decoder

export type UrlCodingMode = 'encode' | 'decode';
export type UrlCodingScope = 'component' | 'full-url';

export interface UrlTransformOptions {
  mode: UrlCodingMode;
  scope: UrlCodingScope;
  plusAsSpace?: boolean; // Optional application/x-www-form-urlencoded '+' decoding
}

export interface UrlTransformResult {
  outputText: string;
  scopeDescription: string;
}

export function transformUrlText(
  rawText: string,
  options: UrlTransformOptions,
): OperationResult<UrlTransformResult> {
  const scopeDescription =
    options.scope === 'component'
      ? 'Component mode (encodeURIComponent / decodeURIComponent) encodes reserved delimiters such as ?, &, =, /, and : for query values.'
      : 'Full URL mode (encodeURI / decodeURI) preserves URL structure characters (://, ?, &, =, /, #) while encoding spaces and Unicode.';

  if (rawText === '') {
    return {
      ok: true,
      data: {
        outputText: '',
        scopeDescription,
      },
    };
  }

  try {
    if (options.mode === 'encode') {
      const outputText =
        options.scope === 'component'
          ? encodeURIComponent(rawText)
          : encodeURI(rawText);
      return { ok: true, data: { outputText, scopeDescription } };
    }

    const prepared =
      options.scope === 'component' && options.plusAsSpace
        ? rawText.replace(/\+/g, ' ')
        : rawText;
    const outputText =
      options.scope === 'component'
        ? decodeURIComponent(prepared)
        : decodeURI(prepared);

    return { ok: true, data: { outputText, scopeDescription } };
   } catch (err) {
    const details =
      err instanceof Error ? err.message : 'Invalid URL input.';

    const errorMessage =
      options.mode === 'encode'
        ? 'Unable to encode the input. It may contain invalid Unicode, such as an unpaired surrogate character.'
        : `Malformed percent-encoded URL input (${details}). Check for incomplete "%" sequences such as "%2" or invalid UTF-8 byte escapes.`;

    return {
      ok: false,
      error: errorMessage,
    };
  }
}