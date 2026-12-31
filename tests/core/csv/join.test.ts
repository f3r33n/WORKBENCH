
import { describe, expect, it } from 'vitest';
import { joinCsvTables, parseCsvText } from '../../../src/core/csv';

function mustParse(csv: string) {
  const result = parseCsvText(csv);

  if (!result.ok) {
    throw new Error(result.error);
  }

  return result.data;
}

describe('CSV joins', () => {
  const left = () =>
    mustParse('id,name\n1,Ada\n2,Bob\n3,Carol');

  const right = () =>
    mustParse('user_id,score\n1,95\n2,80\n4,70');

  it('performs an inner join using matching keys', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.headers).toEqual(['id', 'name', 'score']);
    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', '95'],
      ['2', 'Bob', '80'],
    ]);
    expect(result.data.matchedRowCount).toBe(2);
    expect(result.data.leftOnlyRowCount).toBe(0);
    expect(result.data.rightOnlyRowCount).toBe(0);
  });

  it('performs a left join and preserves unmatched left rows', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'left',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', '95'],
      ['2', 'Bob', '80'],
      ['3', 'Carol', ''],
    ]);
    expect(result.data.matchedRowCount).toBe(2);
    expect(result.data.leftOnlyRowCount).toBe(1);
  });

  it('performs a right join and preserves unmatched right rows', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'right',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', '95'],
      ['2', 'Bob', '80'],
      ['', '', '70'],
    ]);
    expect(result.data.matchedRowCount).toBe(2);
    expect(result.data.rightOnlyRowCount).toBe(1);
  });

  it('performs a full outer join and preserves unmatched rows on both sides', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'full',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', '95'],
      ['2', 'Bob', '80'],
      ['3', 'Carol', ''],
      ['', '', '70'],
    ]);
    expect(result.data.matchedRowCount).toBe(2);
    expect(result.data.leftOnlyRowCount).toBe(1);
    expect(result.data.rightOnlyRowCount).toBe(1);
  });

  it('produces every combination when duplicate keys exist', () => {
    const leftTable = mustParse('id,name\n1,Ada\n1,Alan');
    const rightTable = mustParse('ref,score\n1,90\n1,80\n1,70');

    const result = joinCsvTables(leftTable, rightTable, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toHaveLength(6);
    expect(result.data.matchedRowCount).toBe(6);
  });

  it('supports case-insensitive and trimmed key matching', () => {
    const leftTable = mustParse('id,name\n" A ",Ada');
    const rightTable = mustParse('ref,score\na,95');

    const result = joinCsvTables(leftTable, rightTable, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
      caseSensitiveKeys: false,
      trimKeys: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([[' A ', 'Ada', '95']]);
  });

  it('does not match empty or whitespace-only keys', () => {
    const leftTable = mustParse('id,name\n,Ada\n"   ",Bob');
    const rightTable = mustParse('ref,score\n,90\n"   ",80');

    const result = joinCsvTables(leftTable, rightTable, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'full',
      trimKeys: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([
      ['', 'Ada', ''],
      ['   ', 'Bob', ''],
      ['', '', '90'],
      ['', '', '80'],
    ]);
    expect(result.data.matchedRowCount).toBe(0);
  });

  it('generates unique headers when source columns have duplicate names', () => {
    const leftTable = mustParse('id,name\n1,Ada');
    const rightTable = mustParse('ref,name\n1,Scientist');

    const result = joinCsvTables(leftTable, rightTable, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.headers).toEqual([
      'id',
      'name',
      'name (right)',
    ]);
  });

  it('preserves ragged rows by padding missing cells', () => {
    const leftTable = mustParse('id,name,city\n1,Ada');
    const rightTable = mustParse('ref,score\n1,95');

    const result = joinCsvTables(leftTable, rightTable, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', '', '95'],
    ]);
  });

  it('rejects invalid key column indices', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 10,
      rightKeyColumnIndex: 0,
      joinType: 'inner',
    });

    expect(result.ok).toBe(false);
  });

  it('rejects an invalid join type at runtime', () => {
    const result = joinCsvTables(left(), right(), {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
      joinType: 'cross' as 'inner',
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toBe('Invalid join type.');
    }
  });
});
