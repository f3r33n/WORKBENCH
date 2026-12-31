
import type { JsonParseOutcome, JsonSyntaxErrorInfo, JsonValue, JsonValueType } from './types';

// JSON Parsing, Path Formatting, and Syntax Diagnostics

const SIMPLE_KEY_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function isJsonObject(value: JsonValue): value is { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getJsonValueType(value: JsonValue): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';

  switch (typeof value) {
    case 'string':
      return 'string';
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    default:
      return 'object';
  }
}

/**
 * Formats readable JSON paths matching WORKBENCH conventions:
 * - Nested object keys: `user.address.city`
 * - Root arrays: `$[0].name`
 * - Non-identifier keys: `["first-name"]`
 */
export function formatJsonPath(parentPath: string, segment: string | number): string {
  if (typeof segment === 'number') {
    const base = parentPath || '$';
    return `${base}[${segment}]`;
  }

  if (SIMPLE_KEY_REGEX.test(segment)) {
    return parentPath ? `${parentPath}.${segment}` : segment;
  }

  const escaped = JSON.stringify(segment);
  return parentPath ? `${parentPath}[${escaped}]` : `$[${escaped}]`;
}

function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let column = 1;

  for (let i = 0; i < clamped; i += 1) {
    if (text[i] === '\n') {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return { line, column };
}

/**
 * Scans invalid JSON text to provide actionable troubleshooting hints.
 * The original input is never modified.
 *
 * Bracket validation uses a stack so incorrectly ordered brackets are
 * detected, not just differences in opening and closing counts.
 */
function analyzeCommonJsonMistakes(rawText: string, rawMessage: string): string[] {
  const hints: string[] = [];
  const lower = rawMessage.toLowerCase();

  if (/,\s*[}\]]/.test(rawText)) {
    hints.push(
      'Trailing comma detected before a closing "}" or "]". Standard JSON does not allow trailing commas.',
    );
  }

  if (/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)\s*:/.test(rawText)) {
    hints.push(
      'Found an unquoted object key. All object keys in JSON must be wrapped in double quotes (e.g. "key": value).',
    );
  }

  if (/(^|[\s{[:,])'([^'\\]|\\.)*'/.test(rawText)) {
    hints.push(
      'Single quotes detected. JSON strings and property names must use double quotes (") rather than single quotes (\').',
    );
  }

  if (/\\[^"\\/bfnrtu]/.test(rawText) || /\\u(?![0-9a-fA-F]{4})/.test(rawText)) {
    hints.push(
      'Possible invalid escape sequence. Valid JSON escapes are \\", \\\\, \\/, \\b, \\f, \\n, \\r, \\t, or \\uXXXX.',
    );
  }

  // Check bracket order and string boundaries in one pass.
  const bracketStack: string[] = [];
  let inString = false;
  let escaped = false;
  let mismatchedBrackets = false;

  for (let i = 0; i < rawText.length; i += 1) {
    const ch = rawText[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }

      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      bracketStack.push(ch);
    } else if (ch === '}' || ch === ']') {
      const expectedOpening = ch === '}' ? '{' : '[';

      if (bracketStack[bracketStack.length - 1] === expectedOpening) {
        bracketStack.pop();
      } else {
        mismatchedBrackets = true;
      }
    }
  }

  if (inString) {
    hints.push(
      'Unclosed string literal detected: a closing double quote (") appears to be missing.',
    );
  }

  if (mismatchedBrackets || bracketStack.length > 0) {
    hints.push(
      'Mismatched or unclosed brackets/braces ({ } or [ ]). Check that every opening bracket has a matching closing bracket.',
    );
  }

  if (
    hints.length === 0 &&
    (lower.includes("expected ','") ||
      lower.includes('expected double-quoted') ||
      lower.includes('after property value'))
  ) {
    hints.push(
      'A comma (,) may be missing between properties or array items, or a property name may be missing quotes.',
    );
  }

  if (hints.length === 0 && lower.includes('unexpected end')) {
    hints.push(
      'The JSON input ended unexpectedly. Check for missing closing quotes, braces (}), or brackets (]).',
    );
  }

  return hints;
}

function buildFriendlyErrorMessage(
  rawMessage: string,
  line: number | null,
  column: number | null,
): string {
  const cleaned = rawMessage
    .replace(/\s*\(line \d+ column \d+\)\s*$/i, '')
    .replace(/\s*at position \d+.*$/i, '')
    .trim();

  if (line !== null && column !== null) {
    return `${cleaned} (Line ${line}, Column ${column})`;
  }

  return cleaned || 'Invalid JSON syntax.';
}

export function extractSyntaxErrorDetails(rawText: string, err: unknown): JsonSyntaxErrorInfo {
  const rawMessage = err instanceof Error ? err.message : 'Invalid JSON syntax.';

  let line: number | null = null;
  let column: number | null = null;
  let position: number | null = null;

  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  const posMatch = rawMessage.match(/position\s+(\d+)/i);

  if (posMatch?.[1]) {
    const parsedPos = Number(posMatch[1]);

    if (Number.isFinite(parsedPos)) {
      position = parsedPos;
      const location = offsetToLineColumn(rawText, parsedPos);
      line = location.line;
      column = location.column;
    }
  } else if (lineColMatch?.[1] && lineColMatch[2]) {
    line = Number(lineColMatch[1]);
    column = Number(lineColMatch[2]);
  }

  const hints = analyzeCommonJsonMistakes(rawText, rawMessage);

  return {
    message: buildFriendlyErrorMessage(rawMessage, line, column),
    line,
    column,
    position,
    hints,
  };
}

export function parseJsonStrict(rawText: string): JsonParseOutcome {
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    return {
      ok: false,
      isEmpty: true,
      errorInfo: {
        message: 'JSON input is empty. Paste JSON text or upload a .json file.',
        line: null,
        column: null,
        position: null,
        hints: [],
      },
    };
  }

  // Strip UTF-8 BOM if present at the very start of an uploaded file.
  const cleanInput = rawText.startsWith('\uFEFF') ? rawText.slice(1) : rawText;

  try {
    const parsed = JSON.parse(cleanInput) as JsonValue;
    return { ok: true, value: parsed };
  } catch (err) {
    return {
      ok: false,
      isEmpty: false,
      errorInfo: extractSyntaxErrorDetails(cleanInput, err),
    };
  }
}
