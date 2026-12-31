
import { describe, expect, it } from 'vitest';
import { parseCsvText } from '../../../src/core/csv';
import { filterCsvRows } from '../../../src/core/csv/filterRows';

function mustParse(csv: string) {
  const result = parseCsvText(csv);

  if (!result.ok) {
    throw new Error(result.error);
  }

  return result.data;
}

describe('CSV row filtering', () => {
  it('filters rows using exact equality', () => {
    const table = mustParse(
      'id,name,status\n1,Ada,Active\n2,Grace,Inactive\n3,Alan,Active',
    );

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 2, operator: 'equals', value: 'Active' },
      ],
      matchMode: 'and',
    });

    expect(result.ok).toBe(true);

    if (!result.ok) return;

    expect(result.data.matchedCount).toBe(2);
    expect(result.data.removedCount).toBe(1);
    expect(result.data.table.rows).toEqual([
      ['1', 'Ada', 'Active'],
      ['3', 'Alan', 'Active'],
    ]);
  });

  it('supports notEquals, contains, and notContains', () => {
    const table = mustParse(
      'name,department\nAda,Research\nGrace,Engineering\nAlan,Research',
    );

    const notEquals = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'notEquals', value: 'Research' },
      ],
      matchMode: 'and',
    });

    expect(notEquals.ok).toBe(true);

    if (notEquals.ok) {
      expect(notEquals.data.table.rows).toEqual([
        ['Grace', 'Engineering'],
      ]);
    }

    const contains = filterCsvRows(table, {
      conditions: [
        { columnIndex: 0, operator: 'contains', value: 'ra' },
      ],
      matchMode: 'and',
    });

    expect(contains.ok).toBe(true);

    if (contains.ok) {
      expect(contains.data.table.rows).toEqual([
        ['Grace', 'Engineering'],
      ]);
    }

    const notContains = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'notContains', value: 'Research' },
      ],
      matchMode: 'and',
    });

    expect(notContains.ok).toBe(true);

    if (notContains.ok) {
      expect(notContains.data.table.rows).toEqual([
        ['Grace', 'Engineering'],
      ]);
    }
  });

  it('supports numeric greaterThan and lessThan comparisons', () => {
    const table = mustParse(
      'name,age\nAda,25\nGrace,40\nAlan,18\nMarie,32',
    );

    const greater = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'greaterThan', value: '25' },
      ],
      matchMode: 'and',
    });

    expect(greater.ok).toBe(true);

    if (greater.ok) {
      expect(greater.data.table.rows.map((row) => row[0])).toEqual([
        'Grace',
        'Marie',
      ]);
    }

    const less = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'lessThan', value: '25' },
      ],
      matchMode: 'and',
    });

    expect(less.ok).toBe(true);

    if (less.ok) {
      expect(less.data.table.rows.map((row) => row[0])).toEqual([
        'Alan',
      ]);
    }
  });

  it('supports empty and non-empty cell filtering', () => {
    const table = mustParse(
      'name,email\nAda,ada@example.com\nGrace,\nAlan,"   "\nMarie,marie@example.com',
    );

    const empty = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'isEmpty' },
      ],
      matchMode: 'and',
    });

    expect(empty.ok).toBe(true);

    if (empty.ok) {
      expect(empty.data.table.rows.map((row) => row[0])).toEqual([
        'Grace',
        'Alan',
      ]);
    }

    const nonEmpty = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'isNotEmpty' },
      ],
      matchMode: 'and',
    });

    expect(nonEmpty.ok).toBe(true);

    if (nonEmpty.ok) {
      expect(nonEmpty.data.table.rows.map((row) => row[0])).toEqual([
        'Ada',
        'Marie',
      ]);
    }
  });

  it('combines multiple conditions using AND', () => {
    const table = mustParse(
      'name,department,age\nAda,Research,30\nGrace,Engineering,40\nAlan,Research,20',
    );

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'equals', value: 'Research' },
        { columnIndex: 2, operator: 'greaterThan', value: '25' },
      ],
      matchMode: 'and',
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.table.rows).toEqual([
        ['Ada', 'Research', '30'],
      ]);
    }
  });

  it('combines multiple conditions using OR', () => {
    const table = mustParse(
      'name,department,age\nAda,Research,30\nGrace,Engineering,40\nAlan,Research,20',
    );

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'equals', value: 'Engineering' },
        { columnIndex: 2, operator: 'lessThan', value: '25' },
      ],
      matchMode: 'or',
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.table.rows).toEqual([
        ['Grace', 'Engineering', '40'],
        ['Alan', 'Research', '20'],
      ]);
    }
  });

  it('supports case-insensitive matching by default and case-sensitive matching when enabled', () => {
    const table = mustParse(
      'name\nADA\nada\nAda',
    );

    const insensitive = filterCsvRows(table, {
      conditions: [
        { columnIndex: 0, operator: 'equals', value: 'ada' },
      ],
      matchMode: 'and',
    });

    expect(insensitive.ok).toBe(true);

    if (insensitive.ok) {
      expect(insensitive.data.matchedCount).toBe(3);
    }

    const sensitive = filterCsvRows(table, {
      conditions: [
        { columnIndex: 0, operator: 'equals', value: 'ada' },
      ],
      matchMode: 'and',
      caseSensitive: true,
    });

    expect(sensitive.ok).toBe(true);

    if (sensitive.ok) {
      expect(sensitive.data.table.rows).toEqual([['ada']]);
    }
  });

  it('rejects filtering when no conditions are provided', () => {
    const table = mustParse('name\nAda');

    const result = filterCsvRows(table, {
      conditions: [],
      matchMode: 'and',
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('at least one');
    }
  });

  it('rejects invalid column indices', () => {
    const table = mustParse('name\nAda');

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 5, operator: 'equals', value: 'Ada' },
      ],
      matchMode: 'and',
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('out of range');
    }
  });

  it('rejects invalid numeric comparison values', () => {
    const table = mustParse('name,age\nAda,25');

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 1, operator: 'greaterThan', value: 'not-a-number' },
      ],
      matchMode: 'and',
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('valid numeric');
    }
  });

  it('preserves the original table and its metadata', () => {
    const table = mustParse('id,name\n001,Ada\n002,Grace');
    const originalRows = structuredClone(table.rows);
    const originalHeaders = [...table.headers];

    const result = filterCsvRows(table, {
      conditions: [
        { columnIndex: 0, operator: 'equals', value: '001' },
      ],
      matchMode: 'and',
    });

    expect(result.ok).toBe(true);

    expect(table.rows).toEqual(originalRows);
    expect(table.headers).toEqual(originalHeaders);

    if (result.ok) {
      expect(result.data.table.meta).toEqual(table.meta);
      expect(result.data.table.rows).toEqual([['001', 'Ada']]);
      expect(result.data.table).not.toBe(table);
      expect(result.data.table.rows).not.toBe(table.rows);
    }
  });
});
