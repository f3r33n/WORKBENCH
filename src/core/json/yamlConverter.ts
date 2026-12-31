
import YAML from 'yaml';
import type { OperationResult } from '../common/types';
import { parseJsonStrict } from './parser';
import type { JsonValue } from './types';

export type JsonYamlDirection = 'yaml-to-json' | 'json-to-yaml';

export interface JsonYamlConvertResult {
  convertedText: string;
  sourceFormat: 'yaml' | 'json';
  targetFormat: 'json' | 'yaml';
  lineCount: number;
  characterCount: number;
}

interface YamlTraversalFrame {
  source: unknown[] | Map<unknown, unknown>;
  target: JsonValue[] | Record<string, JsonValue>;
  path: string;
  index: number;
  entries?: Iterator<[unknown, unknown]>;
}

interface JsonNumberTraversalFrame {
  value: JsonValue[] | { [key: string]: JsonValue };
  path: string;
  index: number;
  keys?: string[];
}

function countLines(text: string): number {
  let lines = 1;

  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 10) {
      lines += 1;
    }
  }

  return lines;
}

function makeResult(
  convertedText: string,
  sourceFormat: 'yaml' | 'json',
  targetFormat: 'json' | 'yaml',
): OperationResult<JsonYamlConvertResult> {
  return {
    ok: true,
    data: {
      convertedText,
      sourceFormat,
      targetFormat,
      lineCount: countLines(convertedText),
      characterCount: convertedText.length,
    },
  };
}

function convertYamlValue(rootValue: unknown): OperationResult<JsonValue> {
  if (
    rootValue === null ||
    typeof rootValue === 'string' ||
    typeof rootValue === 'boolean'
  ) {
    return { ok: true, data: rootValue };
  }

  if (typeof rootValue === 'number') {
    if (!Number.isFinite(rootValue)) {
      return {
        ok: false,
        error: 'YAML value at $ is not a finite number and cannot be represented in JSON.',
      };
    }

    return { ok: true, data: rootValue };
  }

  if (typeof rootValue !== 'object') {
    return {
      ok: false,
      error: 'YAML value at $ cannot be represented in JSON.',
    };
  }

  if (!Array.isArray(rootValue) && !(rootValue instanceof Map)) {
    return {
      ok: false,
      error: 'YAML value at $ uses a type that cannot be represented in JSON.',
    };
  }

  const activeObjects = new WeakSet<object>();
  const rootTarget: JsonValue[] | Record<string, JsonValue> = Array.isArray(
    rootValue,
  )
    ? []
    : Object.create(null);

  activeObjects.add(rootValue);

  const stack: YamlTraversalFrame[] = [
    {
      source: rootValue,
      target: rootTarget,
      path: '$',
      index: 0,
      ...(rootValue instanceof Map
        ? { entries: rootValue.entries() }
        : {}),
    },
  ];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];

    if (!frame) break;

    let key: string | number;
    let childValue: unknown;

    if (Array.isArray(frame.source)) {
      if (frame.index >= frame.source.length) {
        activeObjects.delete(frame.source);
        stack.pop();
        continue;
      }

      const index = frame.index;
      frame.index += 1;
      key = index;
      childValue = frame.source[index];
    } else {
      const next = frame.entries?.next();

      if (!next || next.done) {
        activeObjects.delete(frame.source);
        stack.pop();
        continue;
      }

      const [mapKey, mapValue] = next.value;

      if (typeof mapKey !== 'string') {
        return {
          ok: false,
          error: `YAML mapping at ${frame.path} contains a non-string key. JSON object keys must be strings.`,
        };
      }

      key = mapKey;
      childValue = mapValue;
    }

    const childPath =
      typeof key === 'number'
        ? `${frame.path}[${key}]`
        : `${frame.path}.${key}`;

    const assignValue = (value: JsonValue) => {
      if (Array.isArray(frame.target)) {
        frame.target.push(value);
      } else {
        Object.defineProperty(frame.target, key, {
          value,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    };

    if (
      childValue === null ||
      typeof childValue === 'string' ||
      typeof childValue === 'boolean'
    ) {
      assignValue(childValue);
      continue;
    }

    if (typeof childValue === 'number') {
      if (!Number.isFinite(childValue)) {
        return {
          ok: false,
          error: `YAML value at ${childPath} is not a finite number and cannot be represented in JSON.`,
        };
      }

      assignValue(childValue);
      continue;
    }

    if (typeof childValue !== 'object') {
      return {
        ok: false,
        error: `YAML value at ${childPath} cannot be represented in JSON.`,
      };
    }

    if (activeObjects.has(childValue)) {
      return {
        ok: false,
        error: `Circular YAML alias detected at ${childPath}. JSON cannot represent circular references.`,
      };
    }

    if (!Array.isArray(childValue) && !(childValue instanceof Map)) {
      return {
        ok: false,
        error: `YAML value at ${childPath} uses a type that cannot be represented in JSON.`,
      };
    }

    const childTarget: JsonValue[] | Record<string, JsonValue> =
      Array.isArray(childValue) ? [] : Object.create(null);

    assignValue(childTarget);
    activeObjects.add(childValue);

    stack.push({
      source: childValue,
      target: childTarget,
      path: childPath,
      index: 0,
      ...(childValue instanceof Map
        ? { entries: childValue.entries() }
        : {}),
    });
  }

  return { ok: true, data: rootTarget };
}

function validateJsonNumbers(rootValue: JsonValue): string | null {
  const stack: JsonNumberTraversalFrame[] = [];

  if (Array.isArray(rootValue)) {
    stack.push({ value: rootValue, path: '$', index: 0 });
  } else if (rootValue !== null && typeof rootValue === 'object') {
    stack.push({
      value: rootValue,
      path: '$',
      index: 0,
      keys: Object.keys(rootValue),
    });
  } else {
    return typeof rootValue === 'number' && !Number.isFinite(rootValue)
      ? 'JSON value at $ is outside the finite number range and cannot be converted safely.'
      : null;
  }

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];

    if (!frame) break;

    let childValue: JsonValue | undefined;
    let childPath: string;

    if (Array.isArray(frame.value)) {
      if (frame.index >= frame.value.length) {
        stack.pop();
        continue;
      }

      const index = frame.index;
      frame.index += 1;
      childValue = frame.value[index];
      childPath = `${frame.path}[${index}]`;

      if (childValue === undefined) {
        return `JSON array at ${frame.path} contains an undefined value.`;
      }
    } else {
      const keys = frame.keys ?? [];

      if (frame.index >= keys.length) {
        stack.pop();
        continue;
      }

      const key = keys[frame.index];
      frame.index += 1;

      if (key === undefined) continue;

      childValue = frame.value[key];
      childPath = `${frame.path}.${key}`;
    }

    if (typeof childValue === 'number' && !Number.isFinite(childValue)) {
      return `JSON value at ${childPath} is outside the finite number range and cannot be converted safely.`;
    }

    if (Array.isArray(childValue)) {
      stack.push({
        value: childValue,
        path: childPath,
        index: 0,
      });
    } else if (childValue !== null && typeof childValue === 'object') {
      stack.push({
        value: childValue,
        path: childPath,
        index: 0,
        keys: Object.keys(childValue),
      });
    }
  }

  return null;
}

function yamlToJson(rawText: string): OperationResult<JsonYamlConvertResult> {
  if (!rawText.trim()) {
    return { ok: false, error: 'Enter YAML content to convert.' };
  }

  try {
    const documents = YAML.parseAllDocuments(rawText, {
      version: '1.2',
      schema: 'core',
      uniqueKeys: true,
      prettyErrors: true,
    });

    if (documents.length !== 1) {
      return {
        ok: false,
        error: 'Only one YAML document can be converted at a time. Separate documents are not supported.',
      };
    }

    const document = documents[0];

    if (!document) {
      return {
        ok: false,
        error: 'No YAML document was found in the input.',
      };
    }

    const firstError = document.errors[0];

    if (firstError) {
      return {
        ok: false,
        error: firstError.message,
      };
    }

    const firstWarning = document.warnings[0];

    if (firstWarning) {
      return {
        ok: false,
        error: firstWarning.message,
      };
    }

    const parsedValue = document.toJS({
      mapAsMap: true,
      maxAliasCount: 100,
    });

    const converted = convertYamlValue(parsedValue);
    if (!converted.ok) return converted;

    return makeResult(
      JSON.stringify(converted.data, null, 2),
      'yaml',
      'json',
    );
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not parse the YAML input.',
    };
  }
}

function jsonToYaml(rawText: string): OperationResult<JsonYamlConvertResult> {
  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.errorInfo.message,
      details: parsed.errorInfo.hints,
    };
  }

  const numberError = validateJsonNumbers(parsed.value);
  if (numberError) {
    return { ok: false, error: numberError };
  }

  try {
    const convertedText = YAML.stringify(parsed.value, {
      version: '1.2',
      indent: 2,
      lineWidth: 0,
    });

    return makeResult(convertedText, 'json', 'yaml');
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not convert the JSON input to YAML.',
    };
  }
}

export function convertJsonYaml(
  rawText: string,
  direction: JsonYamlDirection,
): OperationResult<JsonYamlConvertResult> {
  return direction === 'yaml-to-json'
    ? yamlToJson(rawText)
    : jsonToYaml(rawText);
}
