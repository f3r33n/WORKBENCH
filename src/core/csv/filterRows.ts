
import type { OperationResult } from '../common/types';
import { getMaxColumnCount } from './parser';
import type { CsvTable } from './types';

// CSV Row Filtering

export type FilterOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'greaterThan'
  | 'lessThan'
  | 'isEmpty'
  | 'isNotEmpty';

export interface FilterCondition {
  columnIndex: number;
  operator: FilterOperator;
  value?: string;
}

export interface FilterRowsOptions {
  conditions: FilterCondition[];
  matchMode: 'and' | 'or';
  caseSensitive?: boolean;
}

export interface FilterRowsResult {
  table: CsvTable;
  matchedCount: number;
  removedCount: number;
}

interface PreparedCondition {
  columnIndex: number;
  operator: FilterOperator;
  value: string;
  comparisonValue: string;
  numericValue: number | null;
}

function parseNumericValue(value: string): number | null {
  const cleaned = value.trim().replace(/,/g, '');

  if (cleaned === '') {
    return null;
  }

  const parsed = Number(cleaned);

  return Number.isFinite(parsed) ? parsed : null;
}

function matchesCondition(
  cellValue: string,
  condition: PreparedCondition,
  caseSensitive: boolean,
): boolean {
  const cell = caseSensitive
    ? cellValue
    : cellValue.toLowerCase();

  const target = condition.comparisonValue;

  switch (condition.operator) {
    case 'equals':
      return cell === target;

    case 'notEquals':
      return cell !== target;

    case 'contains':
      return cell.includes(target);

    case 'notContains':
      return !cell.includes(target);

    case 'greaterThan': {
      const number = parseNumericValue(cellValue);

      return (
        number !== null &&
        condition.numericValue !== null &&
        number > condition.numericValue
      );
    }

    case 'lessThan': {
      const number = parseNumericValue(cellValue);

      return (
        number !== null &&
        condition.numericValue !== null &&
        number < condition.numericValue
      );
    }

    case 'isEmpty':
      return cellValue.trim() === '';

    case 'isNotEmpty':
      return cellValue.trim() !== '';

    default:
      return false;
  }
}

export function filterCsvRows(
  table: CsvTable,
  options: FilterRowsOptions,
): OperationResult<FilterRowsResult> {
  const maxCols = getMaxColumnCount(table);

  if (maxCols === 0) {
    return {
      ok: false,
      error: 'CSV table has no columns to filter.',
    };
  }

  if (options.conditions.length === 0) {
    return {
      ok: false,
      error: 'Add at least one filter condition.',
    };
  }

  if (options.matchMode !== 'and' && options.matchMode !== 'or') {
    return {
      ok: false,
      error: 'Invalid filter match mode.',
    };
  }

  const caseSensitive = options.caseSensitive ?? false;

  // Validate and prepare conditions once rather than repeatedly
  // normalizing their values for every CSV row.
  const preparedConditions: PreparedCondition[] = [];

  for (const condition of options.conditions) {
    if (
      !Number.isInteger(condition.columnIndex) ||
      condition.columnIndex < 0 ||
      condition.columnIndex >= maxCols
    ) {
      return {
        ok: false,
        error: `Selected filter column (${condition.columnIndex + 1}) is out of range.`,
      };
    }

    switch (condition.operator) {
      case 'equals':
      case 'notEquals':
      case 'contains':
      case 'notContains':
      case 'greaterThan':
      case 'lessThan':
      case 'isEmpty':
      case 'isNotEmpty':
        break;

      default:
        return {
          ok: false,
          error: 'An unsupported filter operator was selected.',
        };
    }

    const value = condition.value ?? '';
    let numericValue: number | null = null;

    if (
      condition.operator === 'greaterThan' ||
      condition.operator === 'lessThan'
    ) {
      numericValue = parseNumericValue(value);

      if (numericValue === null) {
        return {
          ok: false,
          error: 'Numeric comparisons require a valid numeric filter value.',
        };
      }
    }

    preparedConditions.push({
      columnIndex: condition.columnIndex,
      operator: condition.operator,
      value,
      comparisonValue: caseSensitive ? value : value.toLowerCase(),
      numericValue,
    });
  }

  // Build the output directly. No intermediate filteredRows array
  // and no cloning of rows that already belong to the input table.
  const filteredRows: string[][] = [];

  for (const row of table.rows) {
    let matches = options.matchMode === 'and';

    for (const condition of preparedConditions) {
      const cellValue = row[condition.columnIndex] ?? '';

      const conditionMatches = matchesCondition(
        cellValue,
        condition,
        caseSensitive,
      );

      if (options.matchMode === 'and' && !conditionMatches) {
        matches = false;
        break;
      }

      if (options.matchMode === 'or' && conditionMatches) {
        matches = true;
        break;
      }
    }

    if (matches) {
      filteredRows.push(row);
    }
  }

  return {
    ok: true,
    data: {
      table: {
        ...table,
        rows: filteredRows,
      },
      matchedCount: filteredRows.length,
      removedCount: table.rows.length - filteredRows.length,
    },
  };
}
