
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// Whitespace Trimming

export interface TrimOptions {
  columnIndices: number[] | 'all';
  trimEdges?: boolean;
  collapseInternalWhitespace?: boolean;
  includeHeaders?: boolean;
}

export interface TrimResult {
  table: CsvTable;
  modifiedCellCount: number;
  modifiedRowCount: number;
}

function transformCellWhitespace(
  value: string,
  trimEdges: boolean,
  collapseInternal: boolean,
): string {
  let next = value;

  if (trimEdges) {
    next = next.trim();
  }

  if (collapseInternal) {
    // Collapse horizontal whitespace runs while preserving intentional line breaks.
    next = next.replace(/[ \t\u00A0]+/g, ' ');
  }

  return next;
}

export function trimCsvWhitespace(
  table: CsvTable,
  options: TrimOptions,
): OperationResult<TrimResult> {
  const trimEdges = options.trimEdges ?? true;
  const collapseInternal = options.collapseInternalWhitespace ?? false;
  const includeHeaders = options.includeHeaders ?? false;

  if (!trimEdges && !collapseInternal) {
    return {
      ok: false,
      error: 'Select at least one whitespace option (trim edges or collapse internal spaces).',
    };
  }

  if (
    options.columnIndices !== 'all' &&
    !Array.isArray(options.columnIndices)
  ) {
    return {
      ok: false,
      error: 'Invalid column selection.',
    };
  }

  const maxCols = getMaxColumnCount(table);

  const targetCols = new Set<number>();

  if (options.columnIndices === 'all') {
    for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
      targetCols.add(colIdx);
    }
  } else {
    for (const colIdx of options.columnIndices) {
      if (
        !Number.isInteger(colIdx) ||
        colIdx < 0 ||
        colIdx >= maxCols
      ) {
        return {
          ok: false,
          error: `Invalid column index: ${colIdx}.`,
        };
      }

      targetCols.add(colIdx);
    }
  }

  if (targetCols.size === 0) {
    return {
      ok: false,
      error: 'Select at least one column to trim.',
    };
  }

  let modifiedCellCount = 0;
  let modifiedRowCount = 0;

  let nextHeaders = table.headers;

  if (includeHeaders) {
    for (const colIdx of targetCols) {
      if (colIdx >= table.headers.length) {
        continue;
      }

      const header = table.headers[colIdx];

      if (header === undefined) {
        continue;
      }

      const updated = transformCellWhitespace(
        header,
        trimEdges,
        collapseInternal,
      );

      if (updated !== header) {
        if (nextHeaders === table.headers) {
          nextHeaders = [...table.headers];
        }

        nextHeaders[colIdx] = updated;
        modifiedCellCount += 1;
      }
    }
  }

  const nextRows: string[][] = [];
  let rowsChanged = false;

  for (const row of table.rows) {
    let nextRow = row;
    let rowChanged = false;

    for (const colIdx of targetCols) {
      if (colIdx >= row.length) {
        continue;
      }

      const cell = row[colIdx];

      if (cell === undefined) {
        continue;
      }

      const updated = transformCellWhitespace(
        cell,
        trimEdges,
        collapseInternal,
      );

      if (updated !== cell) {
        if (!rowChanged) {
          nextRow = [...row];
          rowChanged = true;
        }

        nextRow[colIdx] = updated;
        modifiedCellCount += 1;
      }
    }

    if (rowChanged) {
      modifiedRowCount += 1;
      rowsChanged = true;
    }

    nextRows.push(nextRow);
  }

  return {
    ok: true,
    data: {
      table: {
        ...table,
        headers: nextHeaders,
        rows: rowsChanged ? nextRows : table.rows,
      },
      modifiedCellCount,
      modifiedRowCount,
    },
  };
}
