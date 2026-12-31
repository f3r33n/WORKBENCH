
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Relational Join

export type CsvJoinType = 'inner' | 'left' | 'right' | 'full';

export interface JoinCsvOptions {
  leftKeyColumnIndex: number;
  rightKeyColumnIndex: number;
  joinType: CsvJoinType;
  caseSensitiveKeys?: boolean;
  trimKeys?: boolean;
}

export interface JoinCsvResult {
  table: CsvTable;
  matchedRowCount: number;
  leftOnlyRowCount: number;
  rightOnlyRowCount: number;
}

function normalizeJoinKey(
  value: string,
  caseSensitive: boolean,
  trimKeys: boolean,
): string {
  let key = trimKeys ? value.trim() : value;

  if (!caseSensitive) {
    key = key.toLowerCase();
  }

  return key;
}

function makeUniqueHeader(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }

  const preferred = `${base} (right)`;

  if (!used.has(preferred)) {
    used.add(preferred);
    return preferred;
  }

  let suffix = 2;
  let candidate = `${preferred} ${suffix}`;

  while (used.has(candidate)) {
    suffix += 1;
    candidate = `${preferred} ${suffix}`;
  }

  used.add(candidate);
  return candidate;
}

export function joinCsvTables(
  left: CsvTable,
  right: CsvTable,
  options: JoinCsvOptions,
): OperationResult<JoinCsvResult> {
  const leftCols = getMaxColumnCount(left);
  const rightCols = getMaxColumnCount(right);

  if (
    options.joinType !== 'inner' &&
    options.joinType !== 'left' &&
    options.joinType !== 'right' &&
    options.joinType !== 'full'
  ) {
    return {
      ok: false,
      error: 'Invalid join type.',
    };
  }

  if (leftCols === 0 || rightCols === 0) {
    return {
      ok: false,
      error: 'Both CSV inputs must contain at least one column.',
    };
  }

  const leftKey = options.leftKeyColumnIndex;
  const rightKey = options.rightKeyColumnIndex;

  if (
    !Number.isInteger(leftKey) ||
    !Number.isInteger(rightKey) ||
    leftKey < 0 ||
    leftKey >= leftCols ||
    rightKey < 0 ||
    rightKey >= rightCols
  ) {
    return {
      ok: false,
      error: 'Selected join key column is out of range.',
    };
  }

  const caseSensitive = options.caseSensitiveKeys ?? true;
  const trimKeys = options.trimKeys ?? false;
  const joinType = options.joinType;

  // Build output headers without creating a separate right-column index array.
  const outputHeaders = new Array<string>(leftCols + rightCols - 1);
  const usedHeaders = new Set<string>();

  for (let column = 0; column < leftCols; column += 1) {
    const base = left.headers[column] || `Column ${column + 1}`;
    let candidate = base;
    let suffix = 2;

    while (usedHeaders.has(candidate)) {
      candidate = `${base} (${suffix})`;
      suffix += 1;
    }

    usedHeaders.add(candidate);
    outputHeaders[column] = candidate;
  }

  let outputColumn = leftCols;

  for (let column = 0; column < rightCols; column += 1) {
    if (column === rightKey) continue;

    const base = right.headers[column] || `Column ${column + 1}`;
    outputHeaders[outputColumn] = makeUniqueHeader(base, usedHeaders);
    outputColumn += 1;
  }

  // Map each right-side key to all matching row positions.
  // Multiple positions are required to preserve many-to-many joins.
  const rightIndex = new Map<string, number[]>();

  for (let rowIndex = 0; rowIndex < right.rows.length; rowIndex += 1) {
    const row = right.rows[rowIndex];
    if (!row) continue;

    const rawKey = row[rightKey] ?? '';
    if (rawKey === '') continue;

    const key = normalizeJoinKey(rawKey, caseSensitive, trimKeys);
    if (key === '') continue;

    let matches = rightIndex.get(key);

    if (!matches) {
      matches = [];
      rightIndex.set(key, matches);
    }

    matches.push(rowIndex);
  }

  // One byte per right-side row is sufficient to track match status.
  const matchedRightRows = new Uint8Array(right.rows.length);
  const outputRows: string[][] = [];

  let matchedRowCount = 0;
  let leftOnlyRowCount = 0;
  let rightOnlyRowCount = 0;

  // Allocate only the final output row.
  const buildOutputRow = (
    leftRow: readonly string[] | null,
    rightRow: readonly string[] | null,
  ): string[] => {
    const output = new Array<string>(leftCols + rightCols - 1);

    for (let column = 0; column < leftCols; column += 1) {
      output[column] = leftRow?.[column] ?? '';
    }

    let outputColumnIndex = leftCols;

    for (let column = 0; column < rightCols; column += 1) {
      if (column === rightKey) continue;

      output[outputColumnIndex] = rightRow?.[column] ?? '';
      outputColumnIndex += 1;
    }

    return output;
  };

  for (const leftRow of left.rows) {
    const rawKey = leftRow[leftKey] ?? '';
    const key = normalizeJoinKey(rawKey, caseSensitive, trimKeys);
    const matches = key === '' ? undefined : rightIndex.get(key);

    if (matches && matches.length > 0) {
      for (const rightRowIndex of matches) {
        const rightRow = right.rows[rightRowIndex];
        if (!rightRow) continue;

        outputRows.push(buildOutputRow(leftRow, rightRow));
        matchedRightRows[rightRowIndex] = 1;
        matchedRowCount += 1;
      }
    } else if (joinType === 'left' || joinType === 'full') {
      outputRows.push(buildOutputRow(leftRow, null));
      leftOnlyRowCount += 1;
    }
  }

  if (joinType === 'right' || joinType === 'full') {
    for (let rowIndex = 0; rowIndex < right.rows.length; rowIndex += 1) {
      const rightRow = right.rows[rowIndex];
      if (!rightRow || matchedRightRows[rowIndex] === 1) continue;

      outputRows.push(buildOutputRow(null, rightRow));
      rightOnlyRowCount += 1;
    }
  }

  return {
    ok: true,
    data: {
      table: {
        ...left,
        headers: outputHeaders,
        rows: outputRows,
      },
      matchedRowCount,
      leftOnlyRowCount,
      rightOnlyRowCount,
    },
  };
}
