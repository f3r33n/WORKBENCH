
import type { OperationResult } from '../common/types';
import { formatJsonPath, getJsonValueType, isJsonObject, parseJsonStrict } from './parser';
import type { JsonValue, JsonValueType } from './types';

// Tool 5: Structural JSON Comparison

export type JsonDiffKind = 'added' | 'removed' | 'changed' | 'type-changed';

export interface JsonDiffEntry {
  path: string;
  kind: JsonDiffKind;
  leftType?: JsonValueType;
  rightType?: JsonValueType;
  leftPreview?: string;
  rightPreview?: string;
}

export interface JsonCompareResult {
  identical: boolean;
  addedCount: number;
  removedCount: number;
  changedCount: number;
  typeChangedCount: number;
  totalDifferences: number;
  differences: JsonDiffEntry[];

  // Safety and completeness metadata.
  comparisonComplete: boolean;
  differencesTruncated: boolean;
  scannedNodeCount: number;
  formattedOutputTruncated: boolean;

  // Kept for compatibility with the existing UI.
  leftFormatted: string;
  rightFormatted: string;
}

export const JSON_COMPARE_MAX_NODES = 1_000_000;
export const JSON_COMPARE_MAX_STORED_DIFFERENCES = 5_000;
const FULL_FORMAT_MAX_INPUT_BYTES = 128 * 1024;
const FORMATTED_PREVIEW_MAX_CHARS = 120_000;

interface NodeFrame {
  kind: 'node';
  left: JsonValue | undefined;
  right: JsonValue | undefined;
  hasLeft: boolean;
  hasRight: boolean;
  path: string;
  traversalPath: string;
}

interface ObjectFrame {
  kind: 'object';
  left: { [key: string]: JsonValue };
  right: { [key: string]: JsonValue };
  leftKeys: string[];
  rightKeys: string[];
  index: number;
  traversalPath: string;
}

interface ArrayFrame {
  kind: 'array';
  left: JsonValue[];
  right: JsonValue[];
  index: number;
  maxLength: number;
  traversalPath: string;
}

type CompareFrame = NodeFrame | ObjectFrame | ArrayFrame;

interface DiffCounters {
  addedCount: number;
  removedCount: number;
  changedCount: number;
  typeChangedCount: number;
  totalDifferences: number;
  differencesTruncated: boolean;
}

function formatValuePreview(value: JsonValue): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return `Array(${value.length})`;

  // Avoid allocating another potentially enormous key array just for a preview.
  return 'Object';
}

function recordDifference(
  entry: JsonDiffEntry,
  differences: JsonDiffEntry[],
  counters: DiffCounters,
): void {
  counters.totalDifferences += 1;

  switch (entry.kind) {
    case 'added':
      counters.addedCount += 1;
      break;
    case 'removed':
      counters.removedCount += 1;
      break;
    case 'changed':
      counters.changedCount += 1;
      break;
    case 'type-changed':
      counters.typeChangedCount += 1;
      break;
  }

  if (differences.length < JSON_COMPARE_MAX_STORED_DIFFERENCES) {
    differences.push(entry);
  } else {
    counters.differencesTruncated = true;
  }
}

/**
 * Iterative depth-first comparison.
 *
 * Iterator frames keep the working stack proportional to nesting depth,
 * rather than the number of siblings in a wide object or array.
 *
 * Object key order is ignored. Array index order remains significant.
 */
function diffValues(
  left: JsonValue,
  right: JsonValue,
  differences: JsonDiffEntry[],
): {
  counters: DiffCounters;
  comparisonComplete: boolean;
  scannedNodeCount: number;
} {
  const counters: DiffCounters = {
    addedCount: 0,
    removedCount: 0,
    changedCount: 0,
    typeChangedCount: 0,
    totalDifferences: 0,
    differencesTruncated: false,
  };

  const stack: CompareFrame[] = [
    {
      kind: 'node',
      left,
      right,
      hasLeft: true,
      hasRight: true,
      path: '$',
      traversalPath: '',
    },
  ];

  let scannedNodeCount = 0;
  let comparisonComplete = true;

  while (stack.length > 0) {
    if (scannedNodeCount >= JSON_COMPARE_MAX_NODES) {
      comparisonComplete = false;
      break;
    }

    const frame = stack.pop()!;

    if (frame.kind === 'object') {
      const leftLength = frame.leftKeys.length;
      const totalLength = leftLength + frame.rightKeys.length;

      if (frame.index >= totalLength) continue;

      const index = frame.index;
      frame.index += 1;
      stack.push(frame);

      if (index < leftLength) {
        const key = frame.leftKeys[index]!;
        const hasRight = Object.prototype.hasOwnProperty.call(frame.right, key);
        const childPath = formatJsonPath(frame.traversalPath, key);

        stack.push({
          kind: 'node',
          left: frame.left[key]!,
          right: hasRight ? frame.right[key]! : undefined,
          hasLeft: true,
          hasRight,
          path: childPath,
          traversalPath: childPath,
        });
      } else {
        const key = frame.rightKeys[index - leftLength]!;
        if (Object.prototype.hasOwnProperty.call(frame.left, key)) continue;

        const childPath = formatJsonPath(frame.traversalPath, key);

        stack.push({
          kind: 'node',
          left: undefined,
          right: frame.right[key]!,
          hasLeft: false,
          hasRight: true,
          path: childPath,
          // Preserve the path when traversing an added nested object.
          traversalPath: childPath,
        });
      }

      continue;
    }

    if (frame.kind === 'array') {
      if (frame.index >= frame.maxLength) continue;

      const index = frame.index;
      frame.index += 1;
      stack.push(frame);

      const hasLeft = index < frame.left.length;
      const hasRight = index < frame.right.length;
      const childPath = formatJsonPath(frame.traversalPath, index);

      stack.push({
        kind: 'node',
        left: hasLeft ? frame.left[index]! : undefined,
        right: hasRight ? frame.right[index]! : undefined,
        hasLeft,
        hasRight,
        path: childPath,
        traversalPath: childPath,
      });

      continue;
    }

    scannedNodeCount += 1;

    if (!frame.hasLeft) {
      recordDifference(
        {
          path: frame.path,
          kind: 'added',
          rightType: getJsonValueType(frame.right!),
          rightPreview: formatValuePreview(frame.right!),
        },
        differences,
        counters,
      );
      continue;
    }

    if (!frame.hasRight) {
      recordDifference(
        {
          path: frame.path,
          kind: 'removed',
          leftType: getJsonValueType(frame.left!),
          leftPreview: formatValuePreview(frame.left!),
        },
        differences,
        counters,
      );
      continue;
    }

    const leftValue = frame.left!;
    const rightValue = frame.right!;

    const leftType = getJsonValueType(leftValue);
    const rightType = getJsonValueType(rightValue);

    if (leftType !== rightType) {
      recordDifference(
        {
          path: frame.path,
          kind: 'type-changed',
          leftType,
          rightType,
          leftPreview: formatValuePreview(leftValue),
          rightPreview: formatValuePreview(rightValue),
        },
        differences,
        counters,
      );
      continue;
    }

    if (isJsonObject(leftValue) && isJsonObject(rightValue)) {
      stack.push({
        kind: 'object',
        left: leftValue,
        right: rightValue,
        leftKeys: Object.keys(leftValue),
        rightKeys: Object.keys(rightValue),
        index: 0,
        traversalPath: frame.traversalPath,
      });
      continue;
    }

    if (Array.isArray(leftValue) && Array.isArray(rightValue)) {
      stack.push({
        kind: 'array',
        left: leftValue,
        right: rightValue,
        index: 0,
        maxLength: Math.max(leftValue.length, rightValue.length),
        traversalPath: frame.traversalPath,
      });
      continue;
    }

    if (!Object.is(leftValue, rightValue)) {
      recordDifference(
        {
          path: frame.path,
          kind: 'changed',
          leftType,
          rightType,
          leftPreview: formatValuePreview(leftValue),
          rightPreview: formatValuePreview(rightValue),
        },
        differences,
        counters,
      );
    }
  }

  return { counters, comparisonComplete, scannedNodeCount };
}

function createFormattedOutput(
  rawText: string,
  parsedValue: JsonValue,
): { text: string; truncated: boolean } {
  // Formatting large documents would create another large string in memory.
  if (rawText.length > FULL_FORMAT_MAX_INPUT_BYTES) {
    return {
      text:
        rawText.slice(0, FORMATTED_PREVIEW_MAX_CHARS) +
        '\n\n/* Preview truncated to protect memory. Original input is unchanged. */',
      truncated: true,
    };
  }

  return {
    text: JSON.stringify(parsedValue, null, 2),
    truncated: false,
  };
}

export function compareJsonDocuments(
  rawLeft: string,
  rawRight: string,
): OperationResult<JsonCompareResult> {
  const parsedLeft = parseJsonStrict(rawLeft);

  if (!parsedLeft.ok) {
    return {
      ok: false,
      error: `JSON A error: ${parsedLeft.errorInfo.message}`,
      details: parsedLeft.errorInfo.hints,
    };
  }

  const parsedRight = parseJsonStrict(rawRight);

  if (!parsedRight.ok) {
    return {
      ok: false,
      error: `JSON B error: ${parsedRight.errorInfo.message}`,
      details: parsedRight.errorInfo.hints,
    };
  }

  const differences: JsonDiffEntry[] = [];

  const {
    counters,
    comparisonComplete,
    scannedNodeCount,
  } = diffValues(parsedLeft.value, parsedRight.value, differences);

  const leftFormatted = createFormattedOutput(rawLeft, parsedLeft.value);
  const rightFormatted = createFormattedOutput(rawRight, parsedRight.value);

  return {
    ok: true,
    data: {
      identical: comparisonComplete && counters.totalDifferences === 0,
      addedCount: counters.addedCount,
      removedCount: counters.removedCount,
      changedCount: counters.changedCount,
      typeChangedCount: counters.typeChangedCount,
      totalDifferences: counters.totalDifferences,
      differences,

      comparisonComplete,
      differencesTruncated: counters.differencesTruncated,
      scannedNodeCount,
      formattedOutputTruncated:
        leftFormatted.truncated || rightFormatted.truncated,

      leftFormatted: leftFormatted.text,
      rightFormatted: rightFormatted.text,
    },
  };
}
