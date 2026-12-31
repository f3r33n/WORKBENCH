
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Row Sorting (Preserving Original Cell Strings)

export type SortDirection = 'asc' | 'desc';
export type SortDataType = 'text' | 'numeric' | 'date';
export type EmptyPosition = 'last' | 'first';

export interface SortRowsOptions {
  columnIndex: number;
  direction: SortDirection;
  dataType: SortDataType;
  caseSensitive?: boolean;
  emptyPosition?: EmptyPosition;
}

export interface SortRowsResult {
  table: CsvTable;
  rowCount: number;
  unparsedCount: number;
}

function parseNumericKey(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');

  if (cleaned === '') {
    return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateKey(raw: string): number | null {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return null;
  }

  const timestamp = Date.parse(trimmed);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function sortCsvRows(
  table: CsvTable,
  options: SortRowsOptions,
): OperationResult<SortRowsResult> {
  if (
    !Number.isInteger(options.columnIndex) ||
    options.columnIndex < 0 ||
    options.columnIndex >= getMaxColumnCount(table)
  ) {
    return {
      ok: false,
      error: 'Selected sort column is out of range.',
    };
  }

  if (
    options.direction !== 'asc' &&
    options.direction !== 'desc'
  ) {
    return {
      ok: false,
      error: 'Invalid sort direction.',
    };
  }

  if (
    options.dataType !== 'text' &&
    options.dataType !== 'numeric' &&
    options.dataType !== 'date'
  ) {
    return {
      ok: false,
      error: 'Invalid sort data type.',
    };
  }

  const caseSensitive = options.caseSensitive ?? false;
  const emptyPosition = options.emptyPosition ?? 'last';

  if (emptyPosition !== 'first' && emptyPosition !== 'last') {
    return {
      ok: false,
      error: 'Invalid empty-value position.',
    };
  }

  const dirMultiplier = options.direction === 'asc' ? 1 : -1;

  const collator = new Intl.Collator(undefined, {
    sensitivity: caseSensitive ? 'variant' : 'base',
  });

  interface SortEntry {
    originalIndex: number;
    row: string[];
    rawValue: string;
    isEmpty: boolean;
    numericOrDateKey: number | null;
  }

  let unparsedCount = 0;

  // Cache sort keys once. Keep references to original rows instead
  // of cloning every row before sorting.
  const entries: SortEntry[] = [];

  for (let idx = 0; idx < table.rows.length; idx += 1) {
    const row = table.rows[idx];

    if (!row) {
      continue;
    }

    const rawValue = row[options.columnIndex] ?? '';
    const isEmpty = rawValue.trim() === '';

    let numericOrDateKey: number | null = null;

    if (!isEmpty && options.dataType === 'numeric') {
      numericOrDateKey = parseNumericKey(rawValue);

      if (numericOrDateKey === null) {
        unparsedCount += 1;
      }
    } else if (!isEmpty && options.dataType === 'date') {
      numericOrDateKey = parseDateKey(rawValue);

      if (numericOrDateKey === null) {
        unparsedCount += 1;
      }
    }

    entries.push({
      originalIndex: idx,
      row,
      rawValue,
      isEmpty,
      numericOrDateKey,
    });
  }

  entries.sort((a, b) => {
    // Empty values remain at the selected position in both directions.
    if (a.isEmpty !== b.isEmpty) {
      if (emptyPosition === 'first') {
        return a.isEmpty ? -1 : 1;
      }

      return a.isEmpty ? 1 : -1;
    }

    // Preserve the original order of empty values.
    if (a.isEmpty && b.isEmpty) {
      return a.originalIndex - b.originalIndex;
    }

    let cmp: number;

    if (options.dataType === 'numeric' || options.dataType === 'date') {
      const aKey = a.numericOrDateKey;
      const bKey = b.numericOrDateKey;

      const aValid = aKey !== null;
      const bValid = bKey !== null;

      if (aValid && bValid) {
        cmp = aKey - bKey;
      } else if (aValid !== bValid) {
        // Unparseable non-empty values stay after valid values,
        // regardless of ascending or descending direction.
        return aValid ? -1 : 1;
      } else {
        cmp = collator.compare(a.rawValue, b.rawValue);
      }
    } else {
      cmp = collator.compare(a.rawValue, b.rawValue);
    }

    if (cmp !== 0) {
      return cmp * dirMultiplier;
    }

    // Explicit stable tie-breaker.
    return a.originalIndex - b.originalIndex;
  });

  const sortedRows = entries.map((entry) => entry.row);

  return {
    ok: true,
    data: {
      table: {
        ...table,
        rows: sortedRows,
      },
      rowCount: sortedRows.length,
      unparsedCount,
    },
  };
}
