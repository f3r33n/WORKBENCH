
import { isRowBlank, isRowStrictlyEmpty } from './parser';
import type { CsvTable } from './types';

// Blank Row Detection and Removal

export type BlankRowMode = 'empty-or-whitespace' | 'strictly-empty';

export interface RemoveBlankRowsResult {
  table: CsvTable;
  removedCount: number;
  keptCount: number;
  removedRowNumbers: number[];
}

export function removeBlankRows(
  table: CsvTable,
  mode: BlankRowMode = 'empty-or-whitespace',
): RemoveBlankRowsResult {
  const predicate =
    mode === 'strictly-empty' ? isRowStrictlyEmpty : isRowBlank;

  const nextRows: string[][] = [];
  const removedRowNumbers: number[] = [];

  for (let idx = 0; idx < table.rows.length; idx += 1) {
    const row = table.rows[idx];

    if (!row || predicate(row)) {
      removedRowNumbers.push(idx + 1);
      continue;
    }

    nextRows.push([...row]);
  }

  return {
    table: {
      ...table,
      rows: nextRows,
      meta: {
        ...table.meta,
        blankRowIndices: [],
      },
    },
    removedCount: removedRowNumbers.length,
    keptCount: nextRows.length,
    removedRowNumbers,
  };
}
