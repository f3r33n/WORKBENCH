
import { detectLineEnding, splitLines } from './types';

// Tool 1: Line-Based Text Diff (Myers / LCS with Prefix-Suffix Trimming)

export interface TextDiffOptions {
  ignoreEdgeWhitespace?: boolean;
  caseSensitive?: boolean;
}

export type DiffLineKind = 'unchanged' | 'added' | 'removed' | 'modified';

export interface DiffLineEntry {
  kind: DiffLineKind;
  leftLineNumber: number | null;
  rightLineNumber: number | null;
  leftText?: string;
  rightText?: string;
}

export interface TextDiffResult {
  identical: boolean;
  addedCount: number;
  removedCount: number;
  changedCount: number;
  unchangedCount: number;
  entries: DiffLineEntry[];
  unifiedDiffText: string;
  truncatedMatrixFallback: boolean;
}

function normalizeForCompare(
  line: string,
  options: TextDiffOptions,
): string {
  let out = options.ignoreEdgeWhitespace ? line.trim() : line;

  if (options.caseSensitive === false) {
    out = out.toLowerCase();
  }

  return out;
}

interface RawEditOp {
  type: 'equal' | 'remove' | 'add';
  leftIndex: number | null;
  rightIndex: number | null;
}

interface LineOpsResult {
  ops: RawEditOp[];
  truncatedMatrixFallback: boolean;
}

/**
 * Finds the first position in a sorted numeric array that is >= target.
 */
function lowerBound(values: number[], target: number): number {
  let low = 0;
  let high = values.length;

  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);

    if (values[middle]! < target) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}

/**
 * Computes line-level edit operations using LCS over the non-matching
 * middle slice after trimming matching prefix and suffix lines.
 *
 * Falls back to greedy line synchronization only if the middle DP
 * table exceeds the safe browser memory threshold.
 */
function computeLineOps(
  leftNorm: string[],
  rightNorm: string[],
): LineOpsResult {
  const n = leftNorm.length;
  const m = rightNorm.length;

  let prefix = 0;

  while (
    prefix < n &&
    prefix < m &&
    leftNorm[prefix] === rightNorm[prefix]
  ) {
    prefix++;
  }

  let suffix = 0;

  while (
    suffix < n - prefix &&
    suffix < m - prefix &&
    leftNorm[n - 1 - suffix] === rightNorm[m - 1 - suffix]
  ) {
    suffix++;
  }

  const ops: RawEditOp[] = [];

  for (let i = 0; i < prefix; i++) {
    ops.push({
      type: 'equal',
      leftIndex: i,
      rightIndex: i,
    });
  }

  const midN = n - prefix - suffix;
  const midM = m - prefix - suffix;

  let truncatedMatrixFallback = false;

  if (midN === 0 && midM === 0) {
    // Only matching prefix and suffix existed.
  } else if (midN === 0) {
    for (let j = 0; j < midM; j++) {
      ops.push({
        type: 'add',
        leftIndex: null,
        rightIndex: prefix + j,
      });
    }
  } else if (midM === 0) {
    for (let i = 0; i < midN; i++) {
      ops.push({
        type: 'remove',
        leftIndex: prefix + i,
        rightIndex: null,
      });
    }
  } else if (midN * midM <= 1_500_000) {
    // Classic DP LCS using a flat Int32Array.
    const cols = midM + 1;
    const dp = new Int32Array((midN + 1) * cols);

    for (let i = midN - 1; i >= 0; i--) {
      const a = leftNorm[prefix + i];
      const rowOffset = i * cols;
      const nextRowOffset = (i + 1) * cols;

      for (let j = midM - 1; j >= 0; j--) {
        if (a === rightNorm[prefix + j]) {
          dp[rowOffset + j] =
            (dp[nextRowOffset + j + 1] ?? 0) + 1;
        } else {
          const down = dp[nextRowOffset + j] ?? 0;
          const right = dp[rowOffset + j + 1] ?? 0;

          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;

    while (i < midN && j < midM) {
      if (leftNorm[prefix + i] === rightNorm[prefix + j]) {
        ops.push({
          type: 'equal',
          leftIndex: prefix + i,
          rightIndex: prefix + j,
        });

        i++;
        j++;
      } else if (
        (dp[(i + 1) * cols + j] ?? 0) >=
        (dp[i * cols + (j + 1)] ?? 0)
      ) {
        ops.push({
          type: 'remove',
          leftIndex: prefix + i,
          rightIndex: null,
        });

        i++;
      } else {
        ops.push({
          type: 'add',
          leftIndex: null,
          rightIndex: prefix + j,
        });

        j++;
      }
    }

    while (i < midN) {
      ops.push({
        type: 'remove',
        leftIndex: prefix + i,
        rightIndex: null,
      });

      i++;
    }

    while (j < midM) {
      ops.push({
        type: 'add',
        leftIndex: null,
        rightIndex: prefix + j,
      });

      j++;
    }
  } else {
    // Memory-safe greedy fallback for very large divergent slices.
    truncatedMatrixFallback = true;

    const rightPositions = new Map<string, number[]>();

    for (let j = 0; j < midM; j++) {
      const key = rightNorm[prefix + j]!;
      const positions = rightPositions.get(key);

      if (positions) {
        positions.push(j);
      } else {
        rightPositions.set(key, [j]);
      }
    }

    let i = 0;
    let j = 0;

    while (i < midN && j < midM) {
      const leftValue = leftNorm[prefix + i]!;

      if (leftValue === rightNorm[prefix + j]) {
        ops.push({
          type: 'equal',
          leftIndex: prefix + i,
          rightIndex: prefix + j,
        });

        i++;
        j++;
      } else {
        const candidates = rightPositions.get(leftValue);

        // Binary search avoids rescanning earlier candidate positions.
        const candidateIndex = candidates
          ? lowerBound(candidates, j)
          : -1;

        const nextMatchJ =
          candidateIndex >= 0
            ? candidates?.[candidateIndex]
            : undefined;

        if (
          nextMatchJ !== undefined &&
          nextMatchJ - j <= 64
        ) {
          while (j < nextMatchJ) {
            ops.push({
              type: 'add',
              leftIndex: null,
              rightIndex: prefix + j,
            });

            j++;
          }

          ops.push({
            type: 'equal',
            leftIndex: prefix + i,
            rightIndex: prefix + j,
          });

          i++;
          j++;
        } else {
          ops.push({
            type: 'remove',
            leftIndex: prefix + i,
            rightIndex: null,
          });

          i++;
        }
      }
    }

    while (i < midN) {
      ops.push({
        type: 'remove',
        leftIndex: prefix + i,
        rightIndex: null,
      });

      i++;
    }

    while (j < midM) {
      ops.push({
        type: 'add',
        leftIndex: null,
        rightIndex: prefix + j,
      });

      j++;
    }
  }

  for (let s = 0; s < suffix; s++) {
    ops.push({
      type: 'equal',
      leftIndex: n - suffix + s,
      rightIndex: m - suffix + s,
    });
  }

  return { ops, truncatedMatrixFallback };
}

export function diffTextLines(
  originalText: string,
  modifiedText: string,
  options: TextDiffOptions = {},
): TextDiffResult {
  const leftLines = splitLines(originalText);
  const rightLines = splitLines(modifiedText);

  const leftNorm = leftLines.map((line) =>
    normalizeForCompare(line, options),
  );

  const rightNorm = rightLines.map((line) =>
    normalizeForCompare(line, options),
  );

  const { ops, truncatedMatrixFallback } = computeLineOps(
    leftNorm,
    rightNorm,
  );

  const entries: DiffLineEntry[] = [];

  let addedCount = 0;
  let removedCount = 0;
  let changedCount = 0;
  let unchangedCount = 0;

  let idx = 0;

  while (idx < ops.length) {
    const op = ops[idx]!;

    if (op.type === 'equal') {
      const lIdx = op.leftIndex!;
      const rIdx = op.rightIndex!;

      unchangedCount++;

      entries.push({
        kind: 'unchanged',
        leftLineNumber: lIdx + 1,
        rightLineNumber: rIdx + 1,
        leftText: leftLines[lIdx] ?? '',
        rightText: rightLines[rIdx] ?? '',
      });

      idx++;
      continue;
    }

    // Collect contiguous remove/add hunks.
    const removes: number[] = [];
    const adds: number[] = [];

    while (idx < ops.length && ops[idx]!.type !== 'equal') {
      const current = ops[idx]!;

      if (current.type === 'remove' && current.leftIndex !== null) {
        removes.push(current.leftIndex);
      } else if (
        current.type === 'add' &&
        current.rightIndex !== null
      ) {
        adds.push(current.rightIndex);
      }

      idx++;
    }

    const pairedCount = Math.min(removes.length, adds.length);

    for (let k = 0; k < pairedCount; k++) {
      const lIdx = removes[k]!;
      const rIdx = adds[k]!;

      changedCount++;

      entries.push({
        kind: 'modified',
        leftLineNumber: lIdx + 1,
        rightLineNumber: rIdx + 1,
        leftText: leftLines[lIdx] ?? '',
        rightText: rightLines[rIdx] ?? '',
      });
    }

    for (let k = pairedCount; k < removes.length; k++) {
      const lIdx = removes[k]!;

      removedCount++;

      entries.push({
        kind: 'removed',
        leftLineNumber: lIdx + 1,
        rightLineNumber: null,
        leftText: leftLines[lIdx] ?? '',
      });
    }

    for (let k = pairedCount; k < adds.length; k++) {
      const rIdx = adds[k]!;

      addedCount++;

      entries.push({
        kind: 'added',
        leftLineNumber: null,
        rightLineNumber: rIdx + 1,
        rightText: rightLines[rIdx] ?? '',
      });
    }
  }

  const lineSep = detectLineEnding(modifiedText || originalText);
  const unifiedLines: string[] = [];

  for (const entry of entries) {
    if (entry.kind === 'unchanged') {
      unifiedLines.push(`  ${entry.leftText ?? ''}`);
    } else if (entry.kind === 'removed') {
      unifiedLines.push(`- ${entry.leftText ?? ''}`);
    } else if (entry.kind === 'added') {
      unifiedLines.push(`+ ${entry.rightText ?? ''}`);
    } else {
      unifiedLines.push(`- ${entry.leftText ?? ''}`);
      unifiedLines.push(`+ ${entry.rightText ?? ''}`);
    }
  }

  return {
    identical:
      addedCount === 0 &&
      removedCount === 0 &&
      changedCount === 0,
    addedCount,
    removedCount,
    changedCount,
    unchangedCount,
    entries,
    unifiedDiffText: unifiedLines.join(lineSep),
    truncatedMatrixFallback,
  };
}
