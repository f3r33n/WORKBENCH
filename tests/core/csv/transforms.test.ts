import { describe, expect, it } from 'vitest';
import {
  addTableColumn,
  addTableRow,
  findAndReplaceCsv,
  mergeCsvColumns,
  parseCsvText,
  removeBlankRows,
  removeDuplicateRows,
  removeTableColumn,
  removeTableRow,
  sortCsvRows,
  splitCsvColumn,
  trimCsvWhitespace,
  updateTableCell,
} from '../../../src/core/csv';

function mustParse(csv: string) {
  const res = parseCsvText(csv);
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.data;
}

describe('CSV row & cell transformations', () => {
  it('supports immutable cell, row, and column editing while preserving strings', () => {
    const table = mustParse('id,name\n001,Ada');
    const edited = updateTableCell(table, 0, 0, '009');
    expect(table.rows[0]?.[0]).toBe('001');
    expect(edited.rows[0]?.[0]).toBe('009');

    const withRow = addTableRow(edited);
    expect(withRow.rows.length).toBe(2);
    const removedRow = removeTableRow(withRow, 1);
    expect(removedRow.rows.length).toBe(1);

    const withCol = addTableColumn(removedRow, 'role');
    expect(withCol.headers).toEqual(['id', 'name', 'role']);
    const removedCol = removeTableColumn(withCol, 1);
    expect(removedCol.headers).toEqual(['id', 'role']);
  });

  it('removes duplicate rows by full row or key columns keeping first or last', () => {
    const table = mustParse('id,email,role\n01,a@x.com,user\n02,b@x.com,user\n01,a@x.com,admin');

    const exact = removeDuplicateRows(table, { keyColumnIndices: [], keep: 'first' });
    expect(exact.ok && exact.data.removedCount).toBe(0);

    const firstId = removeDuplicateRows(table, { keyColumnIndices: [0], keep: 'first' });
    expect(firstId.ok).toBe(true);
    if (firstId.ok) {
      expect(firstId.data.removedCount).toBe(1);
      expect(firstId.data.table.rows.map((r) => r[2])).toEqual(['user', 'user']);
    }

    const lastId = removeDuplicateRows(table, { keyColumnIndices: [0], keep: 'last' });
    expect(lastId.ok).toBe(true);
    if (lastId.ok) {
      expect(lastId.data.removedCount).toBe(1);
      expect(lastId.data.table.rows.map((r) => r[2])).toEqual(['user', 'admin']);
    }
  });

  it('removes blank rows without touching rows containing valid values like 0 or false', () => {
    const table = mustParse('a,b\n0,false\n,\n  ,   \n1,2');
    const whitespaceMode = removeBlankRows(table, 'empty-or-whitespace');
    expect(whitespaceMode.removedCount).toBe(2);
    expect(whitespaceMode.table.rows).toEqual([
      ['0', 'false'],
      ['1', '2'],
    ]);

    const strictMode = removeBlankRows(table, 'strictly-empty');
    expect(strictMode.removedCount).toBe(1);
    expect(strictMode.table.rows.length).toBe(3);
  });

  it('trims edge and internal horizontal whitespace on selected or all columns', () => {
    const table = mustParse('code,desc\n" 001 ","  hello   world  "\n" 002 ","  foo\t\tbar  "');
    const res = trimCsvWhitespace(table, {
      columnIndices: [1],
      trimEdges: true,
      collapseInternalWhitespace: true,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.table.rows).toEqual([
      [' 001 ', 'hello world'],
      [' 002 ', 'foo bar'],
    ]);
    expect(res.data.modifiedCellCount).toBe(2);
  });

  it('performs literal and regex find/replace and rejects invalid regexes safely', () => {
    const table = mustParse('id,tag\n001,a.b\n002,axb');
    const literal = findAndReplaceCsv(table, {
      findText: 'a.b',
      replaceText: 'OK',
      useRegex: false,
      caseSensitive: true,
      wholeCellOnly: false,
      columnIndices: [1],
    });
    expect(literal.ok).toBe(true);
    if (literal.ok) {
      expect(literal.data.table.rows).toEqual([
        ['001', 'OK'],
        ['002', 'axb'],
      ]);
    }

    const invalid = findAndReplaceCsv(table, {
      findText: '[unclosed',
      replaceText: 'x',
      useRegex: true,
      caseSensitive: true,
      wholeCellOnly: false,
      columnIndices: 'all',
    });
    expect(invalid.ok).toBe(false);
  });

  it('sorts text, numeric, and date columns while preserving original formatting like leading zeros', () => {
    const table = mustParse('code,score,joined\n0010,20,2025-05-01\n0002,100,2024-01-15\n0005,,2026-03-10');

    const numAsc = sortCsvRows(table, {
      columnIndex: 1,
      direction: 'asc',
      dataType: 'numeric',
      emptyPosition: 'last',
    });
    expect(numAsc.ok).toBe(true);
    if (numAsc.ok) {
      expect(numAsc.data.table.rows.map((r) => r[0])).toEqual(['0010', '0002', '0005']);
      expect(numAsc.data.table.rows.map((r) => r[1])).toEqual(['20', '100', '']);
    }

    const dateDesc = sortCsvRows(table, {
      columnIndex: 2,
      direction: 'desc',
      dataType: 'date',
    });
    expect(dateDesc.ok).toBe(true);
    if (dateDesc.ok) {
      expect(dateDesc.data.table.rows.map((r) => r[0])).toEqual(['0005', '0010', '0002']);
    }
  });

  it('splits columns and merges columns while preserving original data by default', () => {
    const table = mustParse('full_name,code\nAda Lovelace,001\nGrace Hopper,002');
    const split = splitCsvColumn(table, {
      columnIndex: 0,
      delimiter: ' ',
      newColumnNames: ['first_name', 'last_name'],
      removeOriginal: false,
    });
    expect(split.ok).toBe(true);
    if (!split.ok) return;
    expect(split.data.table.headers).toEqual(['full_name', 'first_name', 'last_name', 'code']);
    expect(split.data.table.rows[0]).toEqual(['Ada Lovelace', 'Ada', 'Lovelace', '001']);

    const merged = mergeCsvColumns(split.data.table, {
      columnIndices: [1, 2],
      separator: ' - ',
      outputColumnName: 'display',
      replaceSourceColumns: false,
    });
    expect(merged.ok).toBe(true);
    if (!merged.ok) return;
    expect(merged.data.table.headers).toEqual([
      'full_name',
      'first_name',
      'last_name',
      'code',
      'display',
    ]);
    expect(merged.data.table.rows[0]?.[4]).toBe('Ada - Lovelace');
  });
});
