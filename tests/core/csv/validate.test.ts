import { describe, expect, it } from 'vitest';
import { parseCsvText, validateCsvTable } from '../../../src/core/csv';

function parseTable(csv: string, hasHeaderRow = true) {
  const result = parseCsvText(csv, { hasHeaderRow });

  if (!result.ok) {
    throw new Error(`Test CSV parsing failed: ${result.error}`);
  }

  return result.data;
}

describe('CSV validation', () => {
  it('reports a clean CSV as valid with no issues', () => {
    const table = parseTable('id,name\n001,Alice\n002,Bob');
    const result = validateCsvTable(table);

    expect(result.isValid).toBe(true);
    expect(result.totalRows).toBe(2);
    expect(result.totalColumns).toBe(2);
    expect(result.errorCount).toBe(0);
    expect(result.warningCount).toBe(0);
    expect(result.infoCount).toBe(0);
    expect(result.issues).toEqual([]);
  });

  it('reports duplicate headers with their column locations', () => {
    const table = parseTable('id,name,id\n1,Alice,2');
    const result = validateCsvTable(table);

    const issues = result.issues.filter(
      (issue) => issue.code === 'duplicate-header',
    );

    expect(issues).toHaveLength(2);
    expect(issues.map((issue) => issue.columnNumber)).toEqual([1, 3]);
    expect(issues.every((issue) => issue.rowNumber === 1)).toBe(true);
    expect(result.isValid).toBe(false);
  });

  it('reports missing header names with the correct column number', () => {
    const table = parseTable('id,,email\n1,Alice,a@example.com');
    const result = validateCsvTable(table);

    const issues = result.issues.filter(
      (issue) => issue.code === 'missing-header',
    );

    expect(issues).toHaveLength(1);
    expect(issues[0]?.columnNumber).toBe(2);
    expect(issues[0]?.rowNumber).toBe(1);
  });

  it('reports inconsistent rows using 1-based data-row numbering', () => {
    const table = parseTable('id,name\n1,Alice\n2,Bob,extra');
    const result = validateCsvTable(table);

    const issue = result.issues.find(
      (item) => item.code === 'inconsistent-row',
    );

    expect(issue).toBeDefined();
    expect(issue?.rowNumber).toBe(2);
    expect(issue?.message).toContain('Data row 2');
    expect(issue?.message).toContain('3 columns');
    expect(issue?.message).toContain('expected 2');
  });

  it('reports blank rows using 1-based data-row numbering', () => {
    const table = parseTable('id,name\n1,Alice\n\n2,Bob');
    const result = validateCsvTable(table);

    const issue = result.issues.find(
      (item) => item.code === 'blank-row',
    );

    expect(issue).toBeDefined();
    expect(issue?.rowNumber).toBe(2);
    expect(issue?.severity).toBe('info');
  });

  it('reports potential formula injection with CSV row locations', () => {
    const table = parseTable('user,value\nalice,=CMD()\nbob,+1+1');
    const result = validateCsvTable(table);

    const issues = result.issues.filter(
      (issue) => issue.code === 'formula-injection',
    );

    expect(issues).toHaveLength(2);
    expect(issues.map((issue) => issue.rowNumber)).toEqual([2, 3]);
    expect(issues.map((issue) => issue.value)).toEqual([
      '=CMD()',
      '+1+1',
    ]);
    expect(issues.every((issue) => issue.severity === 'warning')).toBe(true);
    expect(result.isValid).toBe(false);
  });

  it('does not report synthetic headers as missing in headerless CSV files', () => {
    const table = parseTable('001,Alice\n002,Bob', false);
    const result = validateCsvTable(table);

    expect(
      result.issues.filter((issue) => issue.code === 'missing-header'),
    ).toHaveLength(0);
  });

  it('keeps an info-only report valid', () => {
    const table = parseTable('id,name\n1,Alice\n\n2,Bob');
    const result = validateCsvTable(table);

    expect(result.infoCount).toBeGreaterThan(0);
    expect(result.warningCount).toBe(0);
    expect(result.isValid).toBe(true);
  });
});
