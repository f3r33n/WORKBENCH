
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Find and Replace

export interface FindReplaceOptions {
  findText: string;
  replaceText: string;
  useRegex: boolean;
  caseSensitive: boolean;
  wholeCellOnly: boolean;
  columnIndices: number[] | 'all';
  includeHeaders?: boolean;
}

export interface FindReplaceResult {
  table: CsvTable;
  matchCount: number;
  replacedCellCount: number;
  affectedRowCount: number;
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Counts global matches without allocating a match-result array.
 * Advances manually after zero-width matches to prevent an infinite loop.
 */
function countMatches(value: string, matcher: RegExp): number {
  let count = 0;
  matcher.lastIndex = 0;

  let match: RegExpExecArray | null;

  while ((match = matcher.exec(value)) !== null) {
    count += 1;

    if (match[0] === '') {
      matcher.lastIndex += 1;
    }
  }

  matcher.lastIndex = 0;
  return count;
}

export function findAndReplaceCsv(
  table: CsvTable,
  options: FindReplaceOptions,
): OperationResult<FindReplaceResult> {
  if (options.findText === '') {
    return { ok: false, error: 'Enter a search value to find.' };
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
    return { ok: false, error: 'Select at least one target column.' };
  }

  let matcher: RegExp;

  try {
    const flags = options.caseSensitive ? 'g' : 'gi';
    const rawPattern = options.useRegex
      ? options.findText
      : escapeRegExp(options.findText);

    const pattern = options.wholeCellOnly
      ? `^(?:${rawPattern})$`
      : rawPattern;

    matcher = new RegExp(pattern, flags);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Invalid regular expression.';

    return {
      ok: false,
      error: `Invalid regular expression: ${message}`,
    };
  }

  // Preserve the existing protection against patterns that match
  // an empty string without requiring whole-cell matching.
  if (options.useRegex && !options.wholeCellOnly) {
    const emptyMatcher = new RegExp(matcher.source, matcher.flags);

    if (emptyMatcher.exec('')?.[0] === '') {
      return {
        ok: false,
        error:
          'Regular expression matches empty strings and cannot be safely used for global replacement.',
      };
    }
  }

  let matchCount = 0;
  let replacedCellCount = 0;
  let affectedRowCount = 0;

  const replaceCell = (
    value: string,
  ): { next: string; hits: number } => {
    const hits = countMatches(value, matcher);

    if (hits === 0) {
      return { next: value, hits: 0 };
    }

    matcher.lastIndex = 0;

    const next = options.useRegex
      ? value.replace(matcher, options.replaceText)
      : value.replace(matcher, () => options.replaceText);

    return { next, hits };
  };

  let nextHeaders = table.headers;

  if (options.includeHeaders) {
    for (const colIdx of targetCols) {
      if (colIdx >= table.headers.length) {
        continue;
      }

      const header = table.headers[colIdx];

      if (header === undefined) {
        continue;
      }

      const result = replaceCell(header);
      matchCount += result.hits;

      if (result.next !== header) {
        if (nextHeaders === table.headers) {
          nextHeaders = [...table.headers];
        }

        nextHeaders[colIdx] = result.next;
        replacedCellCount += 1;
      }
    }
  }

  let rowsChanged = false;
  const nextRows: string[][] = [];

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

      const result = replaceCell(cell);
      matchCount += result.hits;

      if (result.next !== cell) {
        if (!rowChanged) {
          nextRow = [...row];
          rowChanged = true;
        }

        nextRow[colIdx] = result.next;
        replacedCellCount += 1;
      }
    }

    if (rowChanged) {
      affectedRowCount += 1;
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
      matchCount,
      replacedCellCount,
      affectedRowCount,
    },
  };
}
