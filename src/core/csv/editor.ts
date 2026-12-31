
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Table Editing Helpers (Immutable Operations)

export function createEmptyCsvTable(): CsvTable {
  return {
    headers: ['Column 1', 'Column 2', 'Column 3'],
    rows: [['', '', '']],
    meta: {
      delimiter: ',',
      delimiterLabel: 'Comma (,)',
      hadBom: false,
      lineEnding: '\n',
      hasHeaderRow: true,
      duplicateHeaders: [],
      missingHeaderIndices: [],
      inconsistentRowIndices: [],
      blankRowIndices: [1],
      parseWarnings: [],
      totalRawRows: 2,
    },
  };
}

export function updateTableCell(
  table: CsvTable,
  rowIndex: number,
  colIndex: number,
  value: string,
): CsvTable {
  if (
    !Number.isInteger(rowIndex) ||
    !Number.isInteger(colIndex) ||
    rowIndex < 0 ||
    rowIndex >= table.rows.length ||
    colIndex < 0
  ) {
    return table;
  }

  const currentRow = table.rows[rowIndex];
  if (!currentRow) {
    return table;
  }

  // Copy only the outer array and the row being edited.
  const nextRows = table.rows.slice();
  const nextRow = currentRow.slice();

  while (nextRow.length <= colIndex) {
    nextRow.push('');
  }

  nextRow[colIndex] = value;
  nextRows[rowIndex] = nextRow;

  return { ...table, rows: nextRows };
}

export function updateTableHeader(
  table: CsvTable,
  colIndex: number,
  value: string,
): CsvTable {
  if (!Number.isInteger(colIndex) || colIndex < 0) {
    return table;
  }

  const nextHeaders = table.headers.slice();

  while (nextHeaders.length <= colIndex) {
    nextHeaders.push('');
  }

  nextHeaders[colIndex] = value;

  return { ...table, headers: nextHeaders };
}

export function addTableRow(table: CsvTable, insertAt?: number): CsvTable {
  const width = Math.max(1, getMaxColumnCount(table));
  const emptyRow = Array.from({ length: width }, () => '');
  const nextRows = table.rows.slice();

  if (
    typeof insertAt === 'number' &&
    Number.isInteger(insertAt) &&
    insertAt >= 0 &&
    insertAt <= nextRows.length
  ) {
    nextRows.splice(insertAt, 0, emptyRow);
  } else {
    nextRows.push(emptyRow);
  }

  return { ...table, rows: nextRows };
}

export function removeTableRow(table: CsvTable, rowIndex: number): CsvTable {
  if (
    !Number.isInteger(rowIndex) ||
    rowIndex < 0 ||
    rowIndex >= table.rows.length
  ) {
    return table;
  }

  const nextRows = table.rows.slice();
  nextRows.splice(rowIndex, 1);

  return { ...table, rows: nextRows };
}

export function addTableColumn(table: CsvTable, headerName?: string): CsvTable {
  const colNumber = getMaxColumnCount(table) + 1;
  const nextHeader =
    headerName !== undefined ? headerName : `Column ${colNumber}`;

  const nextHeaders = table.headers.slice();

  while (nextHeaders.length < colNumber - 1) {
    nextHeaders.push(`Column ${nextHeaders.length + 1}`);
  }

  nextHeaders.push(nextHeader);

  const nextRows = table.rows.map((row) => {
    const nextRow = row.slice();

    while (nextRow.length < colNumber - 1) {
      nextRow.push('');
    }

    nextRow.push('');
    return nextRow;
  });

  return { ...table, headers: nextHeaders, rows: nextRows };
}

export function removeTableColumn(table: CsvTable, colIndex: number): CsvTable {
  const maxCols = getMaxColumnCount(table);

  if (
    !Number.isInteger(colIndex) ||
    colIndex < 0 ||
    colIndex >= maxCols ||
    maxCols <= 1
  ) {
    return table;
  }

  const nextHeaders = table.headers.filter((_, idx) => idx !== colIndex);
  const nextRows = table.rows.map((row) =>
    row.filter((_, idx) => idx !== colIndex),
  );

  return { ...table, headers: nextHeaders, rows: nextRows };
}
