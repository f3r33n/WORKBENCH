
import type { OperationResult } from '../common/types';
import { formatJsonPath, isJsonObject, parseJsonStrict } from './parser';
import type { JsonValue } from './types';

// Tool 6: JSON Deep Search (Safe Literal Substring Matching)

export interface JsonSearchScopes {
  keys: boolean;
  strings: boolean;
  numbers: boolean;
  booleans: boolean;
}

export interface JsonSearchOptions {
  query: string;
  caseSensitive?: boolean;
  scopes: JsonSearchScopes;
  maxResults?: number;
}

export type JsonSearchMatchTarget = 'key' | 'string' | 'number' | 'boolean';

export interface JsonSearchMatch {
  path: string;
  target: JsonSearchMatchTarget;
  matchedText: string;
  valuePreview: string;
  rawValueText: string;
  valueTruncated: boolean;
}

export interface JsonSearchResult {
  matches: JsonSearchMatch[];
  totalMatches: number;
  truncated: boolean;
  scanLimited: boolean;
}

interface SearchFrame {
  value: JsonValue;
  path: string;
  keys?: string[];
  index: number;
}

const MAX_SEARCH_NODES = 250_000;
const MAX_SEARCH_DEPTH = 500;
const MAX_PATH_LENGTH = 4_096;
const MAX_VALUE_LENGTH = 10_000;
const MAX_RESULTS = 500;
const TRUNCATION_SUFFIX = ' … [truncated]';

function limitText(value: string): { text: string; truncated: boolean } {
  if (value.length <= MAX_VALUE_LENGTH) {
    return { text: value, truncated: false };
  }

  return {
    text: value.slice(0, MAX_VALUE_LENGTH) + TRUNCATION_SUFFIX,
    truncated: true,
  };
}

function containsQuery(
  haystack: string,
  needle: string,
  caseSensitive: boolean,
): boolean {
  if (caseSensitive) {
    return haystack.includes(needle);
  }

  return haystack.toLowerCase().includes(needle);
}

function summarizeValue(
  value: JsonValue,
): { preview: string; rawText: string; truncated: boolean } {
  if (value === null) {
    return { preview: 'null', rawText: 'null', truncated: false };
  }

  if (typeof value === 'string') {
    const limited = limitText(value);

    return {
      preview: JSON.stringify(limited.text),
      rawText: limited.text,
      truncated: limited.truncated,
    };
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    const text = String(value);

    return { preview: text, rawText: text, truncated: false };
  }

  if (Array.isArray(value)) {
    const summary = `Array(${value.length})`;

    return {
      preview: summary,
      rawText: summary,
      truncated: true,
    };
  }

  // Do not serialize or enumerate the entire object just to display a match.
  return {
    preview: 'Object',
    rawText: 'Object summary — full object was not copied.',
    truncated: true,
  };
}

export function searchJsonText(
  rawText: string,
  options: JsonSearchOptions,
): OperationResult<JsonSearchResult> {
  const query = options.query;

  if (query.trim() === '') {
    return {
      ok: false,
      error: 'Enter a search term to search inside the JSON document.',
    };
  }

  const { keys, strings, numbers, booleans } = options.scopes;

  if (!keys && !strings && !numbers && !booleans) {
    return {
      ok: false,
      error: 'Select at least one search target (keys, strings, numbers, or booleans).',
    };
  }

  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.errorInfo.message,
      details: parsed.errorInfo.hints,
    };
  }

  const caseSensitive = options.caseSensitive ?? false;
  const searchTerm = caseSensitive ? query : query.toLowerCase();

  const requestedLimit = options.maxResults ?? MAX_RESULTS;
  const maxResults = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(MAX_RESULTS, Math.floor(requestedLimit)))
    : MAX_RESULTS;

  const matches: JsonSearchMatch[] = [];
  let totalMatches = 0;
  let visitedNodes = 1;
  let traversalLimited = false;

  const pushMatch = (match: JsonSearchMatch): void => {
    totalMatches += 1;

    if (matches.length < maxResults) {
      matches.push(match);
    }
  };

  const stack: SearchFrame[] = [
    {
      value: parsed.value,
      path: isJsonObject(parsed.value) ? '' : '$',
      index: 0,
    },
  ];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    const value = frame.value;

    if (isJsonObject(value)) {
      if (frame.keys === undefined) {
        frame.keys = Object.keys(value);
      }

      if (frame.index >= frame.keys.length) {
        stack.pop();
        continue;
      }

      const key = frame.keys[frame.index++]!;
      const childValue = value[key]!;
      const childPath = formatJsonPath(frame.path, key);

      if (keys && containsQuery(key, searchTerm, caseSensitive)) {
        const summary = summarizeValue(childValue);

        pushMatch({
          path: childPath,
          target: 'key',
          matchedText: limitText(key).text,
          valuePreview: summary.preview,
          rawValueText: summary.rawText,
          valueTruncated: summary.truncated,
        });
      }

      if (visitedNodes >= MAX_SEARCH_NODES) {
        traversalLimited = true;
        break;
      }

      if (
       stack.length >= MAX_SEARCH_DEPTH ||
       childPath.length > MAX_PATH_LENGTH
      ) {
       traversalLimited = true;
       continue;
      }

      visitedNodes += 1;

      stack.push({
        value: childValue,
        path: childPath,
        index: 0,
      });

      continue;
    }

    if (Array.isArray(value)) {
      if (frame.index >= value.length) {
        stack.pop();
        continue;
      }

      const index = frame.index++;
      const childValue = value[index]!;
      const childPath = formatJsonPath(frame.path, index);

      if (visitedNodes >= MAX_SEARCH_NODES) {
         traversalLimited = true;
        break;
      }

      if (
        stack.length >= MAX_SEARCH_DEPTH ||
        childPath.length > MAX_PATH_LENGTH
      ) {
        traversalLimited = true;
        continue;
      }

      visitedNodes += 1;

      stack.push({
        value: childValue,
        path: childPath,
        index: 0,
      });

      continue;
    }

    stack.pop();

    if (typeof value === 'string' && strings) {
      if (containsQuery(value, searchTerm, caseSensitive)) {
        const limited = limitText(value);

        pushMatch({
          path: frame.path,
          target: 'string',
          matchedText: limited.text,
          valuePreview: JSON.stringify(limited.text),
          rawValueText: limited.text,
          valueTruncated: limited.truncated,
        });
      }
    } else if (typeof value === 'number' && numbers) {
      const numStr = String(value);

      if (containsQuery(numStr, searchTerm, caseSensitive)) {
        pushMatch({
          path: frame.path,
          target: 'number',
          matchedText: numStr,
          valuePreview: numStr,
          rawValueText: numStr,
          valueTruncated: false,
        });
      }
    } else if (typeof value === 'boolean' && booleans) {
      const boolStr = String(value);

      if (containsQuery(boolStr, searchTerm, caseSensitive)) {
        pushMatch({
          path: frame.path,
          target: 'boolean',
          matchedText: boolStr,
          valuePreview: boolStr,
          rawValueText: boolStr,
          valueTruncated: false,
        });
      }
    }
  }

  return {
    ok: true,
    data: {
      matches,
      totalMatches,
      truncated: traversalLimited || totalMatches > matches.length,
      scanLimited: traversalLimited,
    },
  };
}
