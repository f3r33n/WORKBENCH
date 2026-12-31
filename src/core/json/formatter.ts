
import type { OperationResult } from '../common/types';
import { parseJsonStrict } from './parser';
import type { JsonIndentation } from './types';

// Tool 1: JSON Formatter

export interface JsonFormatResult {
  formattedText: string;
  lineCount: number;
  characterCount: number;
}

export function getIndentString(indentation: JsonIndentation): string | number {
  switch (indentation) {
    case '2-spaces':
      return 2;
    case '4-spaces':
      return 4;
    case 'tab':
      return '\t';
  }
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

export function formatJsonText(
  rawText: string,
  indentation: JsonIndentation = '2-spaces',
): OperationResult<JsonFormatResult> {
  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.errorInfo.message,
      details: parsed.errorInfo.hints,
    };
  }

  const formattedText = JSON.stringify(parsed.value, null, getIndentString(indentation));

  return {
    ok: true,
    data: {
      formattedText,
      lineCount: countLines(formattedText),
      characterCount: formattedText.length,
    },
  };
}
