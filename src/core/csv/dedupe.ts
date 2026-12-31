
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// Duplicate Row Detection and Removal

export interface DedupeOptions {
  keyColumnIndices: number[]; // Empty means match across the entire row
  keep: 'first' | 'last';
  caseSensitive?: boolean;
  trimBeforeCompare?: boolean;
}

export interface DedupeResult {
  table: CsvTable;
  removedCount: number;
  keptCount: number;
  removedRowNumbers: number[]; // 1-based data row numbers removed
}

function buildComparisonKey(
  row: readonly string[],
  columnIndices: readonly number[],
  caseSensitive: boolean,
  trimBeforeCompare: boolean,
): string {
  const parts: string[] = [];

  for (const colIdx of columnIndices) {
    let cell = row[colIdx] ?? '';

    if (trimBeforeCompare) {
      cell = cell.trim();
    }

    if (!caseSensitive) {
      cell = cell.toLowerCase();
    }

    parts.push(cell);
  }

  return JSON.stringify(parts);
}

export function removeDuplicateRows(
  table: CsvTable,
  options: DedupeOptions,
): OperationResult<DedupeResult> {
  const maxCols = getMaxColumnCount(table);

  if (maxCols === 0) {
    return {
      ok: false,
      error: 'CSV table has no columns to evaluate.',
    };
  }

  const keyCols =
    options.keyColumnIndices.length > 0
      ? options.keyColumnIndices
      : Array.from({ length: maxCols }, (_, idx) => idx);

  for (const colIdx of keyCols) {
    if (!Number.isInteger(colIdx) || colIdx < 0 || colIdx >= maxCols) {
      return {
        ok: false,
        error: `Selected column index (${colIdx + 1}) is out of range.`,
      };
    }
  }

  const caseSensitive = options.caseSensitive ?? true;
  const trimBeforeCompare = options.trimBeforeCompare ?? false;

  const seen = new Set<string>();
  const nextRows: string[][] = [];
  const removedRowNumbers: number[] = [];

  if (options.keep === 'first') {
    // Retain the first occurrence and build the result directly.
    for (let i = 0; i < table.rows.length; i += 1) {
      const row = table.rows[i] ?? [];
      const key = buildComparisonKey(
        row,
        keyCols,
        caseSensitive,
        trimBeforeCompare,
      );

      if (seen.has(key)) {
        removedRowNumbers.push(i + 1);
        continue;
      }

      seen.add(key);
      nextRows.push([...row]);
    }
  } else {
    // Scan backwards to identify the last occurrence of each key.
    // Reverse the collected output afterward to restore original row order.
    for (let i = table.rows.length - 1; i >= 0; i -= 1) {
      const row = table.rows[i] ?? [];
      const key = buildComparisonKey(
        row,
        keyCols,
        caseSensitive,
        trimBeforeCompare,
      );

      if (seen.has(key)) {
        removedRowNumbers.push(i + 1);
        continue;
      }

      seen.add(key);
      nextRows.push([...row]);
    }

    nextRows.reverse();
    removedRowNumbers.reverse();
  }

  return {
    ok: true,
    data: {
      table: {
        ...table,
        rows: nextRows,
      },
      removedCount: removedRowNumbers.length,
      keptCount: nextRows.length,
      removedRowNumbers,
    },
  };
}
