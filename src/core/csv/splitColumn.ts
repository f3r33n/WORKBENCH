
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Column Splitting

export interface SplitColumnOptions {
  columnIndex: number;
  delimiter: string;
  newColumnNames: string[];
  maxSplits?: number;
  removeOriginal?: boolean;
  trimParts?: boolean;
}

export interface SplitColumnResult {
  table: CsvTable;
  affectedRowCount: number;
  createdColumnNames: string[];
}

function splitWithLimit(
  value: string,
  delimiter: string,
  maxParts?: number,
): string[] {
  if (!maxParts || maxParts <= 1) {
    return value.split(delimiter);
  }

  const parts: string[] = [];
  let cursor = 0;

  for (let i = 1; i < maxParts; i += 1) {
    const idx = value.indexOf(delimiter, cursor);

    if (idx === -1) {
      break;
    }

    parts.push(value.slice(cursor, idx));
    cursor = idx + delimiter.length;
  }

  parts.push(value.slice(cursor));

  return parts;
}

export function splitCsvColumn(
  table: CsvTable,
  options: SplitColumnOptions,
): OperationResult<SplitColumnResult> {
  const maxCols = getMaxColumnCount(table);

  if (
    !Number.isInteger(options.columnIndex) ||
    options.columnIndex < 0 ||
    options.columnIndex >= maxCols
  ) {
    return {
      ok: false,
      error: 'Selected column index is out of range.',
    };
  }

  if (!options.delimiter) {
    return {
      ok: false,
      error: 'Provide a non-empty delimiter to split column values.',
    };
  }

  if (
    options.maxSplits !== undefined &&
    !Number.isFinite(options.maxSplits)
  ) {
    return {
      ok: false,
      error: 'Maximum split count must be a finite number.',
    };
  }

  const removeOriginal = options.removeOriginal ?? false;
  const trimParts = options.trimParts ?? false;

  // Preserve the existing behaviour: values below 2 mean unlimited splitting.
  const maxParts =
    typeof options.maxSplits === 'number' && options.maxSplits >= 2
      ? Math.floor(options.maxSplits)
      : undefined;

  let affectedRowCount = 0;
  let observedMaxParts = Math.max(2, options.newColumnNames.length);

  // Pass 1: determine output width without retaining split arrays.
  for (const row of table.rows) {
    const rawCell = row[options.columnIndex] ?? '';
    const parts = splitWithLimit(rawCell, options.delimiter, maxParts);

    if (parts.length > 1) {
      affectedRowCount += 1;
    }

    if (parts.length > observedMaxParts) {
      observedMaxParts = parts.length;
    }
  }

  const baseName =
    table.headers[options.columnIndex] ||
    `Column ${options.columnIndex + 1}`;

  const createdColumnNames: string[] = [];

  for (let i = 0; i < observedMaxParts; i += 1) {
    const customName = options.newColumnNames[i]?.trim();

    createdColumnNames.push(
      customName || `${baseName}_part_${i + 1}`,
    );
  }

  // Build headers directly at their final positions.
  const nextHeaders: string[] = [];

  for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
    if (colIdx === options.columnIndex) {
      if (!removeOriginal) {
        nextHeaders.push(
          table.headers[colIdx] ?? `Column ${colIdx + 1}`,
        );
      }

      for (const name of createdColumnNames) {
        nextHeaders.push(name);
      }
    } else {
      nextHeaders.push(
        table.headers[colIdx] ?? `Column ${colIdx + 1}`,
      );
    }
  }

  // Pass 2: split again and build each final row directly.
  // Only the current row's temporary split array is retained.
  const nextRows: string[][] = [];

  for (const row of table.rows) {
    const rawCell = row[options.columnIndex] ?? '';
    const parts = splitWithLimit(rawCell, options.delimiter, maxParts);
    const nextRow: string[] = [];

    for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
      if (colIdx === options.columnIndex) {
        if (!removeOriginal) {
          nextRow.push(row[colIdx] ?? '');
        }

        for (let partIdx = 0; partIdx < observedMaxParts; partIdx += 1) {
          const part = parts[partIdx] ?? '';

          nextRow.push(trimParts ? part.trim() : part);
        }
      } else {
        nextRow.push(row[colIdx] ?? '');
      }
    }

    nextRows.push(nextRow);
  }

  return {
    ok: true,
    data: {
      table: {
        ...table,
        headers: nextHeaders,
        rows: nextRows,
      },
      affectedRowCount,
      createdColumnNames,
    },
  };
}
