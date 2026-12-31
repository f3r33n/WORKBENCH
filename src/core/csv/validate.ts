
import type { CsvTable } from './types';
import { getMaxColumnCount, isFormulaLikeValue } from './parser';

// CSV Validation

export type CsvValidationSeverity = 'warning' | 'info';

export type CsvValidationIssueCode =
  | 'duplicate-header'
  | 'missing-header'
  | 'inconsistent-row'
  | 'blank-row'
  | 'formula-injection';

export interface CsvValidationIssue {
  code: CsvValidationIssueCode;
  severity: CsvValidationSeverity;
  message: string;
  rowNumber?: number;
  columnNumber?: number;
  columnName?: string;
  value?: string;
}

export interface CsvValidationResult {
  isValid: boolean;
  totalRows: number;
  totalColumns: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  issues: CsvValidationIssue[];
}

/**
 * Checks a successfully parsed CSV table for structural problems
 * and potentially unsafe spreadsheet formula values.
 *
 * This function does not modify the source table.
 */
export function validateCsvTable(table: CsvTable): CsvValidationResult {
  const issues: CsvValidationIssue[] = [];

  let warningCount = 0;
  let infoCount = 0;

  const addIssue = (issue: CsvValidationIssue): void => {
    issues.push(issue);

    if (issue.severity === 'warning') {
      warningCount += 1;
    } else {
      infoCount += 1;
    }
  };

  const maxColumns = getMaxColumnCount(table);

  // Duplicate headers
  const headerOccurrences = new Map<string, number[]>();

  for (let index = 0; index < table.headers.length; index += 1) {
    const header = table.headers[index] ?? '';
    const existing = headerOccurrences.get(header);

    if (existing) {
      existing.push(index);
    } else {
      headerOccurrences.set(header, [index]);
    }
  }

  for (const [header, indices] of headerOccurrences) {
    if (header.trim() === '' || indices.length <= 1) {
      continue;
    }

    for (const index of indices) {
      addIssue({
        code: 'duplicate-header',
        severity: 'warning',
        message: `Duplicate header "${header}" detected.`,
        rowNumber: 1,
        columnNumber: index + 1,
        columnName: header,
      });
    }
  }

  // Missing headers
  for (const index of table.meta.missingHeaderIndices) {
    addIssue({
      code: 'missing-header',
      severity: 'warning',
      message: `Column ${index + 1} has an empty header name.`,
      rowNumber: 1,
      columnNumber: index + 1,
    });
  }

  // Inconsistent row lengths
  for (const rowNumber of table.meta.inconsistentRowIndices) {
    const row = table.rows[rowNumber - 1] ?? [];

    addIssue({
      code: 'inconsistent-row',
      severity: 'warning',
      message: `Data row ${rowNumber} contains ${row.length} columns; expected ${table.headers.length}.`,
      rowNumber,
    });
  }

  // Blank rows
  for (const rowNumber of table.meta.blankRowIndices) {
    addIssue({
      code: 'blank-row',
      severity: 'info',
      message: `Blank data row detected at row ${rowNumber}.`,
      rowNumber,
    });
  }

  // Potential formula injection.
  // Scan directly to avoid allocating a separate findings array.
  for (let colIdx = 0; colIdx < table.headers.length; colIdx += 1) {
    const header = table.headers[colIdx] ?? '';

    if (isFormulaLikeValue(header)) {
      addIssue({
        code: 'formula-injection',
        severity: 'warning',
        message: `Potential spreadsheet formula detected in Header ${colIdx + 1}.`,
        rowNumber: 1,
        columnNumber: colIdx + 1,
        columnName: `Header ${colIdx + 1}`,
        value: header,
      });
    }
  }

  for (let rowIdx = 0; rowIdx < table.rows.length; rowIdx += 1) {
    const row = table.rows[rowIdx];
    if (!row) {
    continue;
    }

    for (let colIdx = 0; colIdx < row.length; colIdx += 1) {
      const cell = row[colIdx] ?? '';

      if (!isFormulaLikeValue(cell)) {
        continue;
      }

      const columnName =
        table.headers[colIdx] || `Column ${colIdx + 1}`;

      addIssue({
        code: 'formula-injection',
        severity: 'warning',
        message: `Potential spreadsheet formula detected in ${columnName}.`,
        rowNumber: rowIdx + 2,
        columnNumber: colIdx + 1,
        value: cell,
        columnName,
      });
    }
  }

  return {
    isValid: warningCount === 0,
    totalRows: table.rows.length,
    totalColumns: maxColumns,
    errorCount: 0,
    warningCount,
    infoCount,
    issues,
  };
}
