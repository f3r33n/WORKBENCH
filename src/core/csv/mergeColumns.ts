
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Column Merging

export interface MergeColumnsOptions {
  columnIndices: number[];
  separator: string;
  outputColumnName: string;
  skipEmptyValues?: boolean;
  replaceSourceColumns?: boolean;
}

export interface MergeColumnsResult {
  table: CsvTable;
  mergedRowCount: number;
  outputColumnIndex: number;
}

export function mergeCsvColumns(
  table: CsvTable,
  options: MergeColumnsOptions,
): OperationResult<MergeColumnsResult> {
  const maxCols = getMaxColumnCount(table);

  // Deduplicate selected indices while preserving selection order.
  const uniqueIndices: number[] = [];
  const selectedIndices = new Set<number>();
  let firstSelectedIndex = maxCols;

  for (const index of options.columnIndices) {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= maxCols
    ) {
      return {
        ok: false,
        error: `Column index ${index + 1} is out of range.`,
      };
    }

    if (!selectedIndices.has(index)) {
      selectedIndices.add(index);
      uniqueIndices.push(index);

      if (index < firstSelectedIndex) {
        firstSelectedIndex = index;
      }
    }
  }

  if (uniqueIndices.length < 2) {
    return {
      ok: false,
      error: 'Select at least two distinct columns to merge.',
    };
  }

  const outputName = options.outputColumnName.trim();

  if (!outputName) {
    return {
      ok: false,
      error: 'Provide an output column name for the merged column.',
    };
  }

  const skipEmpty = options.skipEmptyValues ?? true;
  const replaceSources = options.replaceSourceColumns ?? false;

  // Build headers directly without an intermediate padded array.
  const nextHeaders: string[] = [];
  let outputColumnIndex: number;

  if (replaceSources) {
    outputColumnIndex = firstSelectedIndex;

    for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
      if (selectedIndices.has(colIdx)) {
        if (colIdx === firstSelectedIndex) {
          outputColumnIndex = nextHeaders.length;
          nextHeaders.push(outputName);
        }
      } else {
        nextHeaders.push(
          table.headers[colIdx] ?? `Column ${colIdx + 1}`,
        );
      }
    }
  } else {
    for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
      nextHeaders.push(
        table.headers[colIdx] ?? `Column ${colIdx + 1}`,
      );
    }

    outputColumnIndex = nextHeaders.length;
    nextHeaders.push(outputName);
  }

  // Build the final rows directly.
  const nextRows: string[][] = [];

  for (const row of table.rows) {
    // Retain only the current row's selected values temporarily.
    const mergeParts: string[] = [];

    for (const colIdx of uniqueIndices) {
      const value = row[colIdx] ?? '';

      if (!skipEmpty || value !== '') {
        mergeParts.push(value);
      }
    }

    const mergedValue = mergeParts.join(options.separator);
    const rowOut: string[] = [];

    if (replaceSources) {
      for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
        if (colIdx === firstSelectedIndex) {
          rowOut.push(mergedValue);
        }

        if (!selectedIndices.has(colIdx)) {
          rowOut.push(row[colIdx] ?? '');
        }
      }
    } else {
      for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
        rowOut.push(row[colIdx] ?? '');
      }

      rowOut.push(mergedValue);
    }

    nextRows.push(rowOut);
  }

  return {
    ok: true,
    data: {
      table: {
        ...table,
        headers: nextHeaders,
        rows: nextRows,
      },
      mergedRowCount: nextRows.length,
      outputColumnIndex,
    },
  };
}
