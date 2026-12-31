
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Comparison Engine

export interface CsvCompareOptions {
  leftKeyColumnIndex: number | null;
  rightKeyColumnIndex: number | null;
  caseSensitiveKeys?: boolean;
  trimKeys?: boolean;
}

export interface CellDiff {
  columnName: string;
  leftValue: string;
  rightValue: string;
}

export interface ChangedRowDiff {
  matchKey: string;
  leftRowNumber: number;
  rightRowNumber: number;
  cellDiffs: CellDiff[];
  leftRow: string[];
  rightRow: string[];
}

export interface UnmatchedRowDiff {
  matchKey: string;
  rowNumber: number;
  row: string[];
}

export interface CsvCompareResult {
  headers: string[];
  addedColumns: string[];
  removedColumns: string[];
  added: UnmatchedRowDiff[];
  removed: UnmatchedRowDiff[];
  changed: ChangedRowDiff[];
  unchangedCount: number;
  warnings: string[];
}

interface IndexedRow {
  displayKey: string;
  rowNumber: number;
  row: string[];
}

function normalizeMatchKey(
  raw: string,
  caseSensitive: boolean,
  trimKeys: boolean,
): string {
  let key = trimKeys ? raw.trim() : raw;

  if (!caseSensitive) {
    key = key.toLowerCase();
  }

  return key;
}

function alignRowToUnified(
  row: readonly string[],
  unifiedToSourceIndices: readonly number[],
  unifiedColumnCount: number,
): string[] {
  const aligned = new Array<string>(unifiedColumnCount).fill('');

  for (
    let unifiedIdx = 0;
    unifiedIdx < unifiedToSourceIndices.length;
    unifiedIdx += 1
  ) {
    const sourceIdx = unifiedToSourceIndices[unifiedIdx];

    if (sourceIdx !== undefined && sourceIdx >= 0) {
      aligned[unifiedIdx] = row[sourceIdx] ?? '';
    }
  }

  return aligned;
}

function findCellDiffs(
  leftRow: readonly string[],
  rightRow: readonly string[],
  leftToUnified: readonly number[],
  rightToUnified: readonly number[],
  unifiedHeaders: readonly string[],
): CellDiff[] | null {
  let diffs: CellDiff[] | null = null;

  for (let colIdx = 0; colIdx < unifiedHeaders.length; colIdx += 1) {
    const leftSourceIdx = leftToUnified[colIdx] ?? -1;
    const rightSourceIdx = rightToUnified[colIdx] ?? -1;

    const leftValue =
      leftSourceIdx === -1 ? '' : (leftRow[leftSourceIdx] ?? '');
    const rightValue =
      rightSourceIdx === -1 ? '' : (rightRow[rightSourceIdx] ?? '');

    if (leftValue !== rightValue) {
      if (diffs === null) {
        diffs = [];
      }

      diffs.push({
        columnName: unifiedHeaders[colIdx] ?? `Column ${colIdx + 1}`,
        leftValue,
        rightValue,
      });
    }
  }

  return diffs;
}

export function compareCsvTables(
  left: CsvTable,
  right: CsvTable,
  options: CsvCompareOptions,
): OperationResult<CsvCompareResult> {
  const leftCols = getMaxColumnCount(left);
  const rightCols = getMaxColumnCount(right);

  if (leftCols === 0 || rightCols === 0) {
    return {
      ok: false,
      error: 'Both CSV inputs must contain at least one column.',
    };
  }

  const leftHeaders: string[] = [];
  const rightHeaders: string[] = [];

  for (let i = 0; i < leftCols; i += 1) {
    leftHeaders.push(left.headers[i] || `Column ${i + 1}`);
  }

  for (let i = 0; i < rightCols; i += 1) {
    rightHeaders.push(right.headers[i] || `Column ${i + 1}`);
  }

  const leftHeaderSet = new Set(leftHeaders);
  const rightHeaderSet = new Set(rightHeaders);

  const addedColumns: string[] = [];
  const removedColumns: string[] = [];

  for (const header of rightHeaders) {
    if (!leftHeaderSet.has(header)) {
      addedColumns.push(header);
    }
  }

  for (const header of leftHeaders) {
    if (!rightHeaderSet.has(header)) {
      removedColumns.push(header);
    }
  }

  // Unified order: left headers followed by newly added right headers.
  const unifiedHeaders = [...leftHeaders, ...addedColumns];

  const warnings: string[] = [];

  if (addedColumns.length > 0 || removedColumns.length > 0) {
    warnings.push(
      'The two CSV files have different columns; comparison includes schema differences.',
    );
  }

  // Map each unified column to its first matching source-header occurrence.
  // This preserves the original behavior for duplicate header names.
  const leftToUnified: number[] = [];
  const rightToUnified: number[] = [];

  for (const header of unifiedHeaders) {
    leftToUnified.push(leftHeaders.indexOf(header));
    rightToUnified.push(rightHeaders.indexOf(header));
  }

  const added: UnmatchedRowDiff[] = [];
  const removed: UnmatchedRowDiff[] = [];
  const changed: ChangedRowDiff[] = [];

  let unchangedCount = 0;

  const unifiedColumnCount = unifiedHeaders.length;

  // Mode 1: positional comparison.
  if (
    options.leftKeyColumnIndex === null ||
    options.rightKeyColumnIndex === null
  ) {
    const maxRows = Math.max(left.rows.length, right.rows.length);

    for (let i = 0; i < maxRows; i += 1) {
      const leftRow = left.rows[i];
      const rightRow = right.rows[i];

      if (!leftRow && rightRow) {
        added.push({
          matchKey: `Row ${i + 1}`,
          rowNumber: i + 1,
          row: alignRowToUnified(
            rightRow,
            rightToUnified,
            unifiedColumnCount,
          ),
        });
        continue;
      }

      if (leftRow && !rightRow) {
        removed.push({
          matchKey: `Row ${i + 1}`,
          rowNumber: i + 1,
          row: alignRowToUnified(
            leftRow,
            leftToUnified,
            unifiedColumnCount,
          ),
        });
        continue;
      }

      if (!leftRow || !rightRow) {
        continue;
      }

      const cellDiffs = findCellDiffs(
        leftRow,
        rightRow,
        leftToUnified,
        rightToUnified,
        unifiedHeaders,
      );

      if (cellDiffs !== null) {
        changed.push({
          matchKey: `Row ${i + 1}`,
          leftRowNumber: i + 1,
          rightRowNumber: i + 1,
          cellDiffs,
          leftRow: alignRowToUnified(
            leftRow,
            leftToUnified,
            unifiedColumnCount,
          ),
          rightRow: alignRowToUnified(
            rightRow,
            rightToUnified,
            unifiedColumnCount,
          ),
        });
      } else {
        unchangedCount += 1;
      }
    }

    return {
      ok: true,
      data: {
        headers: unifiedHeaders,
        addedColumns,
        removedColumns,
        added,
        removed,
        changed,
        unchangedCount,
        warnings,
      },
    };
  }

  // Mode 2: key-column matching.
  const leftKeyIdx = options.leftKeyColumnIndex;
  const rightKeyIdx = options.rightKeyColumnIndex;

  if (
    !Number.isInteger(leftKeyIdx) ||
    !Number.isInteger(rightKeyIdx) ||
    leftKeyIdx < 0 ||
    leftKeyIdx >= leftCols ||
    rightKeyIdx < 0 ||
    rightKeyIdx >= rightCols
  ) {
    return {
      ok: false,
      error: 'Selected comparison key column is out of range.',
    };
  }

  const caseSensitive = options.caseSensitiveKeys ?? true;
  const trimKeys = options.trimKeys ?? false;

  // Keep source rows by reference. Only retain a small number of duplicate
  // labels because the report warning displays at most three.
  const buildBucketedIndex = (
    rows: string[][],
    keyIdx: number,
  ): {
    map: Map<string, IndexedRow[]>;
    duplicateKeys: string[];
  } => {
    const map = new Map<string, IndexedRow[]>();
    const duplicateKeys: string[] = [];
    const duplicateKeySet = new Set<string>();

    for (let idx = 0; idx < rows.length; idx += 1) {
      const row = rows[idx];

      if (!row) {
        continue;
      }

      const rawKey = row[keyIdx] ?? '';
      const normalizedKey = normalizeMatchKey(
        rawKey,
        caseSensitive,
        trimKeys,
      );

      let bucket = map.get(normalizedKey);

      if (bucket === undefined) {
        bucket = [];
        map.set(normalizedKey, bucket);
      } else {
        const displayKey = rawKey || '(empty)';

        if (
          duplicateKeys.length < 3 &&
          !duplicateKeySet.has(displayKey)
        ) {
          duplicateKeySet.add(displayKey);
          duplicateKeys.push(displayKey);
        }
      }

      bucket.push({
        displayKey: rawKey || '(empty)',
        rowNumber: idx + 1,
        row,
      });
    }

    return { map, duplicateKeys };
  };

  const leftIndex = buildBucketedIndex(left.rows, leftKeyIdx);
  const rightIndex = buildBucketedIndex(right.rows, rightKeyIdx);

  if (leftIndex.duplicateKeys.length > 0) {
    warnings.push(
      `Baseline CSV contains duplicate key values (${leftIndex.duplicateKeys.join(', ')}). Matched in occurrence order.`,
    );
  }

  if (rightIndex.duplicateKeys.length > 0) {
    warnings.push(
      `Updated CSV contains duplicate key values (${rightIndex.duplicateKeys.join(', ')}). Matched in occurrence order.`,
    );
  }

  // Process left keys first, then right-only keys. This avoids allocating
  // another Set containing every key from both inputs.
  const processKey = (normalizedKey: string): void => {
    const leftBucket = leftIndex.map.get(normalizedKey);
    const rightBucket = rightIndex.map.get(normalizedKey);

    const leftLength = leftBucket?.length ?? 0;
    const rightLength = rightBucket?.length ?? 0;
    const maxLength = Math.max(leftLength, rightLength);

    for (let occurrence = 0; occurrence < maxLength; occurrence += 1) {
      const leftEntry = leftBucket?.[occurrence];
      const rightEntry = rightBucket?.[occurrence];

      if (!leftEntry && rightEntry) {
        added.push({
          matchKey: rightEntry.displayKey,
          rowNumber: rightEntry.rowNumber,
          row: alignRowToUnified(
            rightEntry.row,
            rightToUnified,
            unifiedColumnCount,
          ),
        });
        continue;
      }

      if (leftEntry && !rightEntry) {
        removed.push({
          matchKey: leftEntry.displayKey,
          rowNumber: leftEntry.rowNumber,
          row: alignRowToUnified(
            leftEntry.row,
            leftToUnified,
            unifiedColumnCount,
          ),
        });
        continue;
      }

      if (!leftEntry || !rightEntry) {
        continue;
      }

      const cellDiffs = findCellDiffs(
        leftEntry.row,
        rightEntry.row,
        leftToUnified,
        rightToUnified,
        unifiedHeaders,
      );

      if (cellDiffs !== null) {
        changed.push({
          matchKey: leftEntry.displayKey,
          leftRowNumber: leftEntry.rowNumber,
          rightRowNumber: rightEntry.rowNumber,
          cellDiffs,
          leftRow: alignRowToUnified(
            leftEntry.row,
            leftToUnified,
            unifiedColumnCount,
          ),
          rightRow: alignRowToUnified(
            rightEntry.row,
            rightToUnified,
            unifiedColumnCount,
          ),
        });
      } else {
        unchangedCount += 1;
      }
    }
  };

  for (const normalizedKey of leftIndex.map.keys()) {
    processKey(normalizedKey);
  }

  for (const normalizedKey of rightIndex.map.keys()) {
    if (!leftIndex.map.has(normalizedKey)) {
      processKey(normalizedKey);
    }
  }

  return {
    ok: true,
    data: {
      headers: unifiedHeaders,
      addedColumns,
      removedColumns,
      added,
      removed,
      changed,
      unchangedCount,
      warnings,
    },
  };
}

export const CSV_COMPARISON_REPORT_FILENAME =
  'workbench-csv-comparison-report.json';

export function serializeCsvComparisonReport(
  report: CsvCompareResult,
): string {
  return JSON.stringify(
    {
      headers: report.headers,
      addedColumns: report.addedColumns,
      removedColumns: report.removedColumns,
      added: report.added,
      removed: report.removed,
      changed: report.changed,
      unchangedCount: report.unchangedCount,
      warnings: report.warnings,
    },
    null,
    2,
  );
}
