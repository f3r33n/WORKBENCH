
import {
  registerSchema,
  validate,
  unregisterSchema,
} from '@hyperjump/json-schema/draft-07';

import { DETAILED } from '@hyperjump/json-schema/experimental';

import { parseJsonStrict } from './parser';
import type { OperationResult } from '../common/types';
import type { JsonValue } from './types';

export interface JsonSchemaValidationError {
  instancePath: string;
  schemaPath: string;
  keyword: string;
  message: string;
  params: Record<string, unknown>;
}

export interface JsonSchemaValidationResult {
  valid: boolean;
  errorCount: number;
  errors: JsonSchemaValidationError[];
}

interface HyperjumpError {
  keyword: string;
  absoluteKeywordLocation: string;
  instanceLocation: string;
  errors?: HyperjumpError[];
}

interface ErrorTraversalFrame {
  nodes: HyperjumpError[];
  index: number;
  forcedKeyword?: string;
}

const MAX_REPORTED_ERRORS = 500;
let schemaSequence = 0;

function decodeUriFragment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function decodePointerToken(token: string): string {
  return token.replace(/~1/g, '/').replace(/~0/g, '~');
}

function escapeJsonPointerToken(token: string): string {
  return token.replace(/~/g, '~0').replace(/\//g, '~1');
}

function getPointerTokens(pointer: string): string[] {
  if (!pointer || pointer === '#') {
    return [];
  }

  const hashIndex = pointer.indexOf('#');
  const fragment = hashIndex >= 0
    ? pointer.slice(hashIndex + 1)
    : pointer;

  const decoded = decodeUriFragment(fragment);

  if (!decoded || decoded === '/') {
    return decoded === '/' ? [''] : [];
  }

  const normalized = decoded.startsWith('/')
    ? decoded.slice(1)
    : decoded;

  return normalized.split('/').map(decodePointerToken);
}

function pointerPath(pointer: string): string {
  const tokens = getPointerTokens(pointer);

  if (tokens.length === 0) {
    return '$';
  }

  return `/${tokens.map(escapeJsonPointerToken).join('/')}`;
}

function getAtPointer(
  value: unknown,
  pointer: string,
): unknown {
  let current = value;

  for (const token of getPointerTokens(pointer)) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }

    if (Array.isArray(current)) {
      if (!/^(0|[1-9]\d*)$/.test(token)) {
        return undefined;
      }

      const index = Number(token);

      if (!Number.isSafeInteger(index) || index >= current.length) {
        return undefined;
      }

      current = current[index];
      continue;
    }

    if (!Object.prototype.hasOwnProperty.call(current, token)) {
      return undefined;
    }

    current = (current as Record<string, unknown>)[token];
  }

  return current;
}

function keywordName(keyword: string): string {
  const lastSegment = keyword.split('/').pop() ?? keyword;

  try {
    return decodeURIComponent(lastSegment);
  } catch {
    return lastSegment;
  }
}

function schemaPath(location: string): string {
  const hashIndex = location.indexOf('#');

  if (hashIndex < 0) {
    return location;
  }

  const fragment = location.slice(hashIndex + 1);
  return fragment ? `#${decodeUriFragment(fragment)}` : '#';
}

function getErrorMessage(keyword: string, path: string): string {
  const messages: Record<string, string> = {
    type: `Incorrect value type at ${path}.`,
    minimum: `Value at ${path} is below the minimum.`,
    maximum: `Value at ${path} exceeds the maximum.`,
    exclusiveMinimum: `Value at ${path} does not exceed the exclusive minimum.`,
    exclusiveMaximum: `Value at ${path} does not meet the exclusive maximum.`,
    minLength: `Value at ${path} is shorter than allowed.`,
    maxLength: `Value at ${path} is longer than allowed.`,
    pattern: `Value at ${path} does not match the required pattern.`,
    enum: `Value at ${path} is not an allowed option.`,
    const: `Value at ${path} does not match the required constant.`,
    uniqueItems: `Array at ${path} contains duplicate items.`,
    minItems: `Array at ${path} contains too few items.`,
    maxItems: `Array at ${path} contains too many items.`,
    minProperties: `Object at ${path} has too few properties.`,
    maxProperties: `Object at ${path} has too many properties.`,
  };

  return messages[keyword] ?? `Validation failed for '${keyword}' at ${path}.`;
}

function appendError(
  result: JsonSchemaValidationError[],
  error: JsonSchemaValidationError,
): void {
  if (result.length < MAX_REPORTED_ERRORS) {
    result.push(error);
  }
}

function collectErrors(
  nodes: HyperjumpError[],
  schema: JsonValue,
  data: JsonValue,
): JsonSchemaValidationError[] {
  const result: JsonSchemaValidationError[] = [];

  const stack: ErrorTraversalFrame[] = [
    { nodes, index: 0 },
  ];

  let visited = 0;
  const maxTraversal = MAX_REPORTED_ERRORS * 10;

  while (stack.length > 0 && result.length < MAX_REPORTED_ERRORS) {
    if (visited >= maxTraversal) {
      break;
    }

    const frame = stack[stack.length - 1];

    if (!frame) {
      break;
    }

    if (frame.index >= frame.nodes.length) {
      stack.pop();
      continue;
    }

    const node = frame.nodes[frame.index];
    frame.index += 1;
    visited += 1;

    if (!node) {
      continue;
    }

    const keyword = frame.forcedKeyword ?? keywordName(node.keyword);

    // A required error belongs to each missing property, not its parent.
    if (keyword === 'required') {
      const required = getAtPointer(
        schema,
        node.absoluteKeywordLocation,
      );

      const instance = getAtPointer(data, node.instanceLocation);

      if (
        Array.isArray(required) &&
        instance !== null &&
        typeof instance === 'object' &&
        !Array.isArray(instance)
      ) {
        for (const property of required) {
          if (
            typeof property !== 'string' ||
            Object.prototype.hasOwnProperty.call(instance, property)
          ) {
            continue;
          }

          const parentPath = pointerPath(node.instanceLocation);
          const instancePath = parentPath === '$'
            ? `/${escapeJsonPointerToken(property)}`
            : `${parentPath}/${escapeJsonPointerToken(property)}`;

          appendError(result, {
            instancePath,
            schemaPath: schemaPath(node.absoluteKeywordLocation),
            keyword: 'required',
            message: `Missing required property '${property}'.`,
            params: { missingProperty: property },
          });

          if (result.length >= MAX_REPORTED_ERRORS) {
            break;
          }
        }
      } else {
        appendError(result, {
          instancePath: pointerPath(node.instanceLocation),
          schemaPath: schemaPath(node.absoluteKeywordLocation),
          keyword: 'required',
          message: 'One or more required properties are missing.',
          params: {},
        });
      }

      if (node.errors?.length) {
        stack.push({
          nodes: node.errors,
          index: 0,
        });
      }

      continue;
    }

    // Hyperjump nests the failing additional-property details underneath
    // the additionalProperties keyword. Preserve that keyword on the child.
    if (keyword === 'additionalProperties' && node.errors?.length) {
      stack.push({
        nodes: node.errors,
        index: 0,
        forcedKeyword: 'additionalProperties',
      });
      continue;
    }

    if (node.errors?.length) {
      stack.push({
        nodes: node.errors,
        index: 0,
      });
      continue;
    }

    const instancePath = pointerPath(node.instanceLocation);

    appendError(result, {
      instancePath,
      schemaPath: schemaPath(node.absoluteKeywordLocation),
      keyword,
      message: keyword === 'additionalProperties'
        ? `Unexpected additional property at ${instancePath}.`
        : getErrorMessage(keyword, instancePath),
      params: {},
    });
  }

  return result;
}

function containsUnsupportedReferences(value: JsonValue): boolean {
  const stack: unknown[] = [value];
  let visited = 0;

  while (stack.length > 0) {
    const current = stack.pop();
    visited += 1;

    // Prevent pathological schemas from causing an unbounded pre-scan.
    if (visited > 100_000) {
      return true;
    }

    if (Array.isArray(current)) {
      for (const child of current) {
        stack.push(child);
      }
      continue;
    }

    if (typeof current !== 'object' || current === null) {
      continue;
    }

    const record = current as Record<string, unknown>;

    if (record.$async === true) {
      return true;
    }

    if (
      typeof record.$ref === 'string' &&
      record.$ref.trim() !== '' &&
      !record.$ref.trim().startsWith('#')
    ) {
      return true;
    }

    for (const child of Object.values(record)) {
      stack.push(child);
    }
  }

  return false;
}

function createSchemaUri(): string {
  schemaSequence += 1;
  return `https://workbench.invalid/schema/${schemaSequence}`;
}

export async function validateJsonSchema(
  rawData: string,
  rawSchema: string,
): Promise<OperationResult<JsonSchemaValidationResult>> {
  const parsedData = parseJsonStrict(rawData);

  if (!parsedData.ok) {
    return {
      ok: false,
      error: parsedData.isEmpty
        ? 'Enter JSON data to validate.'
        : `Invalid JSON data: ${parsedData.errorInfo.message}`,
    };
  }

  const parsedSchema = parseJsonStrict(rawSchema);

  if (!parsedSchema.ok) {
    return {
      ok: false,
      error: parsedSchema.isEmpty
        ? 'Enter a JSON Schema.'
        : `Invalid JSON Schema syntax: ${parsedSchema.errorInfo.message}`,
    };
  }

  const data = parsedData.value;
  const schema = parsedSchema.value;

  if (
    typeof schema !== 'boolean' &&
    (typeof schema !== 'object' || schema === null || Array.isArray(schema))
  ) {
    return {
      ok: false,
      error: 'A JSON Schema must be an object or a boolean value.',
    };
  }

  if (containsUnsupportedReferences(schema)) {
    return {
      ok: false,
      error: 'External references and asynchronous schemas are not supported. Only local references are allowed.',
    };
  }

  const schemaUri = createSchemaUri();
  let registered = false;

  try {
    registerSchema(
      schema,
      schemaUri,
      'http://json-schema.org/draft-07/schema',
    );

    registered = true;

    // Hyperjump's DETAILED output is typed by the package. This local
    // structural type keeps the error traversal independent of its
    // internal output-unit type.
    const output = await validate(schemaUri, data, DETAILED) as unknown as {
      valid: boolean;
      errors?: HyperjumpError[];
    };

    if (output.valid) {
      return {
        ok: true,
        data: {
          valid: true,
          errorCount: 0,
          errors: [],
        },
      };
    }

    const errors = output.errors
      ? collectErrors(output.errors, schema, data)
      : [];

    return {
      ok: true,
      data: {
        valid: false,
        errorCount: errors.length,
        errors,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error
        ? `Invalid or unsupported JSON Schema: ${error.message}`
        : 'Could not validate this JSON Schema.',
    };
  } finally {
    if (registered) {
      unregisterSchema(schemaUri);
    }
  }
}
