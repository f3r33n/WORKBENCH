import type { OperationResult } from '../common/types';

// Tool 8: Plain-Text Find & Replace (Literal & Regex, Preview First)

export interface TextFindReplaceOptions {
  findText: string;
  replaceText: string;
  useRegex: boolean;
  caseSensitive: boolean;
  wholeWord: boolean;
}

export type TextReplaceScope = 'preview' | 'replace-first' | 'replace-all';

export interface TextFindReplaceResult {
  matchCount: number;
  replacedCount: number;
  outputText: string;
}

function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSearchRegex(
  options: TextFindReplaceOptions,
  global: boolean,
): OperationResult<RegExp> {
  if (options.findText.length === 0) {
    return { ok: false, error: 'Enter text or a pattern in the Find field.' };
  }

  const baseSource = options.useRegex
    ? options.findText
    : escapeRegExpLiteral(options.findText);

  const source = options.wholeWord
    ? `\\b(?:${baseSource})\\b`
    : baseSource;

  const flags = `${global ? 'g' : ''}${options.caseSensitive ? '' : 'i'}`;

  try {
    return {
      ok: true,
      data: new RegExp(source, flags),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Invalid regular expression.';

    return {
      ok: false,
      error: `Invalid regular expression: ${message}`,
    };
  }
}

/**
 * Counts matches without allocating an array containing every match.
 * Zero-length matches are rejected to avoid ambiguous replacement behavior.
 */
function countMatches(
  rawText: string,
  regex: RegExp,
  useRegex: boolean,
): OperationResult<number> {
  let count = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    if (match[0].length === 0) {
      return {
        ok: false,
        error: useRegex
          ? 'This regular expression can match an empty string in the input. Please use a pattern that matches at least one character.'
          : 'The search pattern produced an empty match.',
      };
    }

    count++;

    // Defensive guard: this should not be needed for non-empty matches,
    // but prevents an accidental infinite loop if the matching logic changes.
    if (regex.lastIndex <= match.index) {
      regex.lastIndex = match.index + 1;
    }
  }

  return { ok: true, data: count };
}

export function findAndReplaceText(
  rawText: string,
  options: TextFindReplaceOptions,
  scope: TextReplaceScope,
): OperationResult<TextFindReplaceResult> {
  const countRegexResult = buildSearchRegex(options, true);

  if (!countRegexResult.ok) {
    return countRegexResult;
  }

  const countResult = countMatches(
    rawText,
    countRegexResult.data,
    options.useRegex,
  );

  if (!countResult.ok) {
    return countResult;
  }

  const matchCount = countResult.data;

  if (scope === 'preview' || matchCount === 0) {
    return {
      ok: true,
      data: {
        matchCount,
        replacedCount: 0,
        outputText: rawText,
      },
    };
  }

  const replacementRegexResult = buildSearchRegex(
    options,
    scope === 'replace-all',
  );

  if (!replacementRegexResult.ok) {
    return replacementRegexResult;
  }

  const replacementRegex = replacementRegexResult.data;

  // Literal mode treats replacement text literally.
  // Regex mode preserves native replacement tokens such as $&, $1 and $'.
  const outputText = options.useRegex
    ? rawText.replace(replacementRegex, options.replaceText)
    : rawText.replace(replacementRegex, () => options.replaceText);

  return {
    ok: true,
    data: {
      matchCount,
      replacedCount: scope === 'replace-first' ? 1 : matchCount,
      outputText,
    },
  };
}