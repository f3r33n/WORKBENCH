
import type { OperationResult } from '../common/types';
import { isJsonObject, parseJsonStrict } from './parser';
import type { JsonValue } from './types';

// JSON to TypeScript Interface & Type Inference

export interface JsonToTsOptions {
  rootName?: string;
}

export interface JsonToTsResult {
  code: string;
  interfaceCount: number;
  disclaimer: string;
}

const VALID_TS_PROP_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const MAX_TYPE_DEPTH = 64;
const MAX_INFERENCE_NODES = 20_000;
const MAX_ARRAY_SAMPLE_SIZE = 100;
const MAX_OBJECT_PROPERTIES = 5_000;
const MAX_PROPERTY_NAME_LENGTH = 256;
const MAX_OUTPUT_LENGTH = 2 * 1024 * 1024;

type PrimitiveName =
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'unknown';

type InferredType =
  | { kind: 'primitive'; name: PrimitiveName }
  | { kind: 'array'; element: InferredType | null }
  | { kind: 'object'; fields: Map<string, FieldShape> }
  | { kind: 'union'; members: InferredType[] };

interface FieldShape {
  optional: boolean;
  type: InferredType;
}

interface InferenceContext {
  visitedNodes: number;
  sampledArrays: boolean;
}

class TypeInferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TypeInferenceError';
  }
}

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return 'Root';
  }

  let joined = parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  if (/^[0-9]/.test(joined)) {
    joined = `Type${joined}`;
  }

  return joined;
}

function sanitizeRootIdentifier(raw?: string): string {
  return toPascalCase(raw?.trim() || 'Root');
}

function primitive(name: PrimitiveName): InferredType {
  return { kind: 'primitive', name };
}

function mergeTypes(types: InferredType[]): InferredType {
  const primitives = new Set<PrimitiveName>();
  const arrayElements: InferredType[] = [];
  const objectNodes: Array<
    Extract<InferredType, { kind: 'object' }>
  > = [];

  for (const type of types) {
    const candidates = type.kind === 'union' ? type.members : [type];

    for (const candidate of candidates) {
      switch (candidate.kind) {
        case 'primitive':
          primitives.add(candidate.name);
          break;

        case 'array':
          if (candidate.element) {
            arrayElements.push(candidate.element);
          }
          break;

        case 'object':
          objectNodes.push(candidate);
          break;
      }
    }
  }

  const members: InferredType[] = [];

  for (const name of primitives) {
    members.push(primitive(name));
  }

  if (arrayElements.length > 0) {
    members.push({
      kind: 'array',
      element: mergeTypes(arrayElements),
    });
  } else if (
    types.some(
      (type) =>
        type.kind === 'array' &&
        type.element === null,
    )
  ) {
    members.push({ kind: 'array', element: null });
  }

  if (objectNodes.length === 1) {
    members.push(objectNodes[0]!);
  } else if (objectNodes.length > 1) {
    const allKeys = new Set<string>();

    for (const object of objectNodes) {
      for (const key of object.fields.keys()) {
        allKeys.add(key);
      }
    }

    const mergedFields = new Map<string, FieldShape>();

    for (const key of allKeys) {
      let missingInSome = false;
      let anyOptional = false;
      const presentTypes: InferredType[] = [];

      for (const object of objectNodes) {
        const field = object.fields.get(key);

        if (!field) {
          missingInSome = true;
        } else {
          if (field.optional) {
            anyOptional = true;
          }

          presentTypes.push(field.type);
        }
      }

      mergedFields.set(key, {
        optional: missingInSome || anyOptional,
        type: mergeTypes(presentTypes),
      });
    }

    members.push({
      kind: 'object',
      fields: mergedFields,
    });
  }

  if (members.length === 0) {
    return primitive('unknown');
  }

  if (members.length === 1) {
    return members[0]!;
  }

  return {
    kind: 'union',
    members,
  };
}

function inferFromValue(
  value: JsonValue,
  context: InferenceContext,
  depth = 0,
): InferredType {
  context.visitedNodes += 1;

  if (context.visitedNodes > MAX_INFERENCE_NODES) {
    throw new TypeInferenceError(
      `Type generation stopped because the JSON exceeds the inference limit of ${MAX_INFERENCE_NODES.toLocaleString()} values. Try a smaller input.`,
    );
  }

  if (depth > MAX_TYPE_DEPTH) {
    throw new TypeInferenceError(
      `JSON nesting exceeds the maximum supported depth of ${MAX_TYPE_DEPTH} levels.`,
    );
  }

  if (value === null) {
    return primitive('null');
  }

  if (typeof value === 'string') {
    return primitive('string');
  }

  if (typeof value === 'number') {
    return primitive('number');
  }

  if (typeof value === 'boolean') {
    return primitive('boolean');
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { kind: 'array', element: null };
    }

    const sampleCount = Math.min(
      value.length,
      MAX_ARRAY_SAMPLE_SIZE,
    );

    if (value.length > sampleCount) {
      context.sampledArrays = true;
    }

    const inferredItems: InferredType[] = [];

    for (let index = 0; index < sampleCount; index += 1) {
      inferredItems.push(
        inferFromValue(value[index]!, context, depth + 1),
      );
    }

    return {
      kind: 'array',
      element: mergeTypes(inferredItems),
    };
  }

  const keys = Object.keys(value);

  if (keys.length > MAX_OBJECT_PROPERTIES) {
    throw new TypeInferenceError(
      `An object contains ${keys.length.toLocaleString()} properties. The maximum supported per object is ${MAX_OBJECT_PROPERTIES.toLocaleString()}.`,
    );
  }

  const fields = new Map<string, FieldShape>();

  for (const key of keys) {
    if (key.length > MAX_PROPERTY_NAME_LENGTH) {
      throw new TypeInferenceError(
        `A property name exceeds the maximum supported length of ${MAX_PROPERTY_NAME_LENGTH} characters.`,
      );
    }

    fields.set(key, {
      optional: false,
      type: inferFromValue(value[key]!, context, depth + 1),
    });
  }

  return {
    kind: 'object',
    fields,
  };
}

function formatPropertyKey(key: string): string {
  return VALID_TS_PROP_REGEX.test(key)
    ? key
    : JSON.stringify(key);
}

function buildDisclaimer(sampledArrays: boolean): string {
  const base =
    'Types are inferred from this JSON example; optionality and union types reflect only observed values, not a complete formal JSON Schema.';

  return sampledArrays
    ? `${base} Large arrays were sampled using at most ${MAX_ARRAY_SAMPLE_SIZE} elements per array. Types present only in unsampled elements may be missing.`
    : base;
}

export function generateTypeScriptFromJson(
  rawText: string,
  options: JsonToTsOptions = {},
): OperationResult<JsonToTsResult> {
  const parsed = parseJsonStrict(rawText);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.errorInfo.message,
      details: parsed.errorInfo.hints,
    };
  }

  const rootName = sanitizeRootIdentifier(options.rootName);

  const context: InferenceContext = {
    visitedNodes: 0,
    sampledArrays: false,
  };

  let rootInferred: InferredType;

  try {
    rootInferred = inferFromValue(
      parsed.value,
      context,
    );
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof TypeInferenceError
          ? error.message
          : 'Could not infer TypeScript types from the JSON input.',
    };
  }

  const declarations: string[] = [];
  const usedNames = new Set<string>();
  const signatureToName = new Map<string, string>();

  let interfaceCount = 0;
  let outputLength = 0;

  const appendDeclaration = (declaration: string): void => {
    outputLength += declaration.length + 2;

    if (outputLength > MAX_OUTPUT_LENGTH) {
      throw new TypeInferenceError(
        `Generated TypeScript exceeds the ${(
          MAX_OUTPUT_LENGTH /
          (1024 * 1024)
        ).toFixed(0)} MB output limit. Try a smaller or simpler JSON input.`,
      );
    }

    declarations.push(declaration);
  };

  const reserveUniqueName = (suggested: string): string => {
    const base = toPascalCase(suggested);

    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }

    let index = 2;

    while (usedNames.has(`${base}${index}`)) {
      index += 1;
    }

    const candidate = `${base}${index}`;
    usedNames.add(candidate);

    return candidate;
  };

  const renderType = (
    type: InferredType,
    nameHint: string,
    depth: number,
  ): string => {
    if (depth > MAX_TYPE_DEPTH) {
      return 'unknown';
    }

    switch (type.kind) {
      case 'primitive':
        return type.name;

      case 'object':
        return renderObjectInterface(
          type,
          nameHint,
          false,
          depth,
        );

      case 'array': {
        if (!type.element) {
          return 'unknown[]';
        }

        const elementType = renderType(
          type.element,
          `${nameHint}Item`,
          depth + 1,
        );

        return type.element.kind === 'union'
          ? `(${elementType})[]`
          : `${elementType}[]`;
      }

      case 'union': {
        const rendered = new Set<string>();

        for (const member of type.members) {
          rendered.add(
            renderType(member, nameHint, depth + 1),
          );
        }

        return Array.from(rendered).join(' | ');
      }
    }
  };

  const renderObjectInterface = (
    object: Extract<InferredType, { kind: 'object' }>,
    suggestedName: string,
    isRootObject: boolean,
    depth: number,
  ): string => {
    const fieldLines: string[] = [];

    for (const [key, shape] of object.fields.entries()) {
      const childHint = toPascalCase(key);
      const renderedType = renderType(
        shape.type,
        childHint,
        depth + 1,
      );

      const optionalMarker = shape.optional ? '?' : '';

      fieldLines.push(
        `  ${formatPropertyKey(key)}${optionalMarker}: ${renderedType};`,
      );
    }

    const bodySignature = fieldLines.join('\n');

    const existingName = !isRootObject
      ? signatureToName.get(bodySignature)
      : undefined;

    if (existingName && bodySignature !== '') {
      return existingName;
    }

    const interfaceName = isRootObject
      ? (() => {
          usedNames.add(rootName);
          return rootName;
        })()
      : reserveUniqueName(suggestedName);

    if (bodySignature && !isRootObject) {
      signatureToName.set(bodySignature, interfaceName);
    }

    interfaceCount += 1;

    const block =
      fieldLines.length > 0
        ? `export interface ${interfaceName} {\n${bodySignature}\n}`
        : `export interface ${interfaceName} {\n  [key: string]: unknown;\n}`;

    appendDeclaration(block);

    return interfaceName;
  };

  try {
    if (
      isJsonObject(parsed.value) &&
      rootInferred.kind === 'object'
    ) {
      renderObjectInterface(
        rootInferred,
        rootName,
        true,
        0,
      );
    } else {
      usedNames.add(rootName);

      const rootTypeExpression = renderType(
        rootInferred,
        rootName,
        0,
      );

      appendDeclaration(
        `export type ${rootName} = ${rootTypeExpression};`,
      );
    }

    // Root declaration first, followed by helper interfaces.
    const rootDeclaration = declarations.pop();

    const orderedDeclarations = rootDeclaration
      ? [rootDeclaration, ...declarations]
      : declarations;

    const code = orderedDeclarations.join('\n\n');

    if (code.length > MAX_OUTPUT_LENGTH) {
      throw new TypeInferenceError(
        'Generated TypeScript exceeds the maximum output size.',
      );
    }

    return {
      ok: true,
      data: {
        code,
        interfaceCount,
        disclaimer: buildDisclaimer(context.sampledArrays),
      },
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof TypeInferenceError
          ? error.message
          : 'Could not generate TypeScript definitions from this JSON input.',
    };
  }
}
