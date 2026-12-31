
import { JSONPath } from 'jsonpath-plus';
import { parseJsonStrict } from './parser';
import type { JsonValue } from './types';
import type { OperationResult } from '../common/types';

export const JSONPATH_MAX_RESULTS = 1000;

const JSONPATH_MAX_VISITS = 1_000_000;
const JSONPATH_MAX_RECURSIVE_DEPTH = 256;

export interface JsonPathResult {
  expression: string;
  matches: JsonValue[];
  matchCount: number;
  truncated: boolean;
}

class JsonPathLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JsonPathLimitError';
  }
}

function validateJsonPathExpression(
  expression: string,
): OperationResult<string> {
  const path = expression.trim();

  if (!path) {
    return { ok: false, error: 'Enter a JSONPath expression.' };
  }

  if (path.length > 500) {
    return {
      ok: false,
      error: 'JSONPath expression is too long (maximum 500 characters).',
    };
  }

  if (!path.startsWith('$')) {
    return {
      ok: false,
      error: 'A JSONPath expression must start with "$".',
    };
  }

  let bracketDepth = 0;
  let quote: "'" | '"' | null = null;
  let escaped = false;

  for (let index = 0; index < path.length; index += 1) {
    const char = path[index];

    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === quote) {
        quote = null;
      }

      continue;
    }

    if (char === "'" || char === '"') {
      if (bracketDepth === 0) {
        return {
          ok: false,
          error: 'Quoted property names must be inside brackets.',
        };
      }

      quote = char;
    } else if (char === '[') {
      bracketDepth += 1;
    } else if (char === ']') {
      bracketDepth -= 1;

      if (bracketDepth < 0) {
        return {
          ok: false,
          error: 'Unexpected closing bracket in JSONPath expression.',
        };
      }
    }
  }

  if (quote) {
    return {
      ok: false,
      error: 'Unclosed quote in JSONPath expression.',
    };
  }

  if (bracketDepth !== 0) {
    return {
      ok: false,
      error: 'Unclosed bracket in JSONPath expression.',
    };
  }

  if (/\[\s*\?\s*\(/.test(path)) {
    return {
      ok: false,
      error:
        'Filter expressions are disabled for security. Use property selection, wildcards, indexes, or slices.',
    };
  }

  if (/\.\.\s*$/.test(path)) {
    return {
      ok: false,
      error:
        'Recursive descent must be followed by a property or wildcard.',
    };
  }

  return { ok: true, data: path };
}

function isObject(
  value: JsonValue,
): value is { [key: string]: JsonValue } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getArrayIndex(index: string, length: number): number | null {
  if (!/^-?\d+$/.test(index)) {
    return null;
  }

  const parsed = Number(index);

  if (!Number.isSafeInteger(parsed)) {
    return null;
  }

  const normalized = parsed < 0 ? length + parsed : parsed;

  return normalized >= 0 && normalized < length
    ? normalized
    : null;
}

function getSliceBounds(
  token: string,
  length: number,
): { start: number; end: number; step: number } | null {
  const parts = token.split(':');

  if (parts.length < 2 || parts.length > 3) {
    return null;
  }

  const [rawStart, rawEnd, rawStep] = parts;

  const parseOptional = (
    value: string | undefined,
  ): number | null => {
    if (value === undefined || value === '') {
      return null;
    }

    if (!/^-?\d+$/.test(value)) {
      return null;
    }

    const parsed = Number(value);

    return Number.isSafeInteger(parsed) ? parsed : null;
  };

  const startValue = parseOptional(rawStart);
  const endValue = parseOptional(rawEnd);
  const stepValue = parseOptional(rawStep);

  if (
    (rawStart !== '' && startValue === null) ||
    (rawEnd !== '' && endValue === null) ||
    (rawStep !== undefined && stepValue === null)
  ) {
    return null;
  }

  const step = stepValue ?? 1;

  if (step === 0) {
    return null;
  }

  if (step > 0) {
    const normalize = (
      value: number | null,
      fallback: number,
    ): number => {
      if (value === null) {
        return fallback;
      }

      const adjusted = value < 0 ? length + value : value;

      return Math.max(0, Math.min(length, adjusted));
    };

    return {
      start: normalize(startValue, 0),
      end: normalize(endValue, length),
      step,
    };
  }

  const normalizeReverse = (
    value: number | null,
    fallback: number,
  ): number => {
    if (value === null) {
      return fallback;
    }

    const adjusted = value < 0 ? length + value : value;

    return Math.max(-1, Math.min(length - 1, adjusted));
  };

  return {
    start: normalizeReverse(startValue, length - 1),
    end: normalizeReverse(endValue, -1),
    step,
  };
}

function getUnionIndexes(
  token: string,
  length: number,
): number[] | null {
  const parts = token.split(',');

  if (parts.length < 2) {
    return null;
  }

  const indexes: number[] = [];

  for (const part of parts) {
    const index = getArrayIndex(part.trim(), length);

    if (index === null) {
      return null;
    }

    indexes.push(index);
  }

  return indexes;
}

function* getChildren(value: JsonValue): Generator<JsonValue> {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const child = value[index];

      if (child !== undefined) {
        yield child;
      }
    }

    return;
  }

  if (isObject(value)) {
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const child = value[key];

        if (child !== undefined) {
          yield child;
        }
      }
    }
  }
}

function* evaluatePath(
  root: JsonValue,
  tokens: string[],
  consumeVisit: () => void,
): Generator<JsonValue> {
  function* evaluate(
    value: JsonValue,
    tokenIndex: number,
  ): Generator<JsonValue> {
    consumeVisit();

    if (tokenIndex >= tokens.length) {
      yield value;
      return;
    }

    const token = tokens[tokenIndex];

    if (token === undefined) {
      yield value;
      return;
    }

    if (token === '..') {
      const selector = tokens[tokenIndex + 1];

      if (
        selector === undefined ||
        selector === '..'
      ) {
        throw new Error('Invalid recursive descent expression.');
      }

      yield* recursiveSelect(
        value,
        selector,
        tokenIndex + 2,
        0,
      );

      return;
    }

    yield* applySelector(value, token, tokenIndex + 1);
  }

  function* recursiveSelect(
    value: JsonValue,
    selector: string,
    nextIndex: number,
    recursiveDepth: number,
  ): Generator<JsonValue> {
    consumeVisit();

    if (recursiveDepth > JSONPATH_MAX_RECURSIVE_DEPTH) {
      throw new JsonPathLimitError(
        `Recursive descent exceeded the maximum depth of ${JSONPATH_MAX_RECURSIVE_DEPTH}.`,
      );
    }

    yield* applySelector(value, selector, nextIndex);

    for (const child of getChildren(value)) {
      yield* recursiveSelect(
        child,
        selector,
        nextIndex,
        recursiveDepth + 1,
      );
    }
  }

  function* applySelector(
    value: JsonValue,
    selector: string,
    nextIndex: number,
  ): Generator<JsonValue> {
    if (selector === '*') {
      for (const child of getChildren(value)) {
        consumeVisit();
        yield* evaluate(child, nextIndex);
      }

      return;
    }

    if (Array.isArray(value)) {
      if (selector.includes(':')) {
        const bounds = getSliceBounds(selector, value.length);

        if (!bounds) {
          throw new Error('Invalid JSONPath array slice.');
        }

        const { start, end, step } = bounds;

        if (step > 0) {
          for (let index = start; index < end; index += step) {
            consumeVisit();

            const child = value[index];

            if (child !== undefined) {
              yield* evaluate(child, nextIndex);
            }
          }
        } else {
          for (let index = start; index > end; index += step) {
            consumeVisit();

            const child = value[index];

            if (child !== undefined) {
              yield* evaluate(child, nextIndex);
            }
          }
        }

        return;
      }

      if (selector.includes(',')) {
        const indexes = getUnionIndexes(selector, value.length);

        if (!indexes) {
          throw new Error('Invalid JSONPath array union.');
        }

        for (const index of indexes) {
          consumeVisit();

          const child = value[index];

          if (child !== undefined) {
            yield* evaluate(child, nextIndex);
          }
        }

        return;
      }

      const index = getArrayIndex(selector, value.length);

      if (index !== null) {
        const child = value[index];

        if (child !== undefined) {
          yield* evaluate(child, nextIndex);
        }
      }

      return;
    }

    if (isObject(value)) {
      if (Object.prototype.hasOwnProperty.call(value, selector)) {
        const child = value[selector];

        if (child !== undefined) {
          yield* evaluate(child, nextIndex);
        }

        return;
      }

      if (selector.includes(',')) {
        for (const key of selector.split(',')) {
          const property = key.trim();

          if (Object.prototype.hasOwnProperty.call(value, property)) {
            const child = value[property];

            if (child !== undefined) {
              yield* evaluate(child, nextIndex);
            }
          }
        }
      }
    }
  }

  yield* evaluate(root, 0);
}

export function queryJsonPath(
  rawText: string,
  expression: string,
): OperationResult<JsonPathResult> {
  const validated = validateJsonPathExpression(expression);

  if (!validated.ok) {
    return validated;
  }

  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.isEmpty
        ? 'Enter JSON data before running a JSONPath query.'
        : parsed.errorInfo.message,
    };
  }

  try {
    const tokens = JSONPath.toPathArray(validated.data);

    if (
      tokens.length === 0 ||
      tokens[0] !== '$'
    ) {
      return {
        ok: false,
        error: 'Invalid JSONPath expression.',
      };
    }

    const pathTokens = tokens.slice(1);
    const matches: JsonValue[] = [];

    let matchCount = 0;
    let visits = 0;

    const consumeVisit = (): void => {
      visits += 1;

      if (visits > JSONPATH_MAX_VISITS) {
        throw new JsonPathLimitError(
          'JSONPath query exceeded the traversal limit. Try a narrower expression.',
        );
      }
    };

    for (const value of evaluatePath(
      parsed.value,
      pathTokens,
      consumeVisit,
    )) {
      matchCount += 1;

      if (matches.length < JSONPATH_MAX_RESULTS) {
        matches.push(value);
      }
    }

    return {
      ok: true,
      data: {
        expression: validated.data,
        matches,
        matchCount,
        truncated: matchCount > JSONPATH_MAX_RESULTS,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not execute this JSONPath expression.',
    };
  }
}
