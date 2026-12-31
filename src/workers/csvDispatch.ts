
import type { OperationResult } from '../core/common/types';
import {
  compareCsvTables,
  convertCsvToJson,
  convertJsonToCsv,
  detectCsvDelimiter,
  filterCsvRows,
  findAndReplaceCsv,
  mergeCsvColumns,
  joinCsvTables,
  parseCsvText,
  removeBlankRows,
  removeDuplicateRows,
  serializeCsv,
  sortCsvRows,
  splitCsvColumn,
  trimCsvWhitespace,
  type BlankRowMode,
  type CsvCompareOptions,
  type CsvExportOptions,
  type CsvParseOptions,
  type CsvTable,
  type CsvToJsonOptions,
  type DedupeOptions,
  type FilterRowsOptions,
  type FindReplaceOptions,
  type JsonToCsvOptions,
  type MergeColumnsOptions,
  type JoinCsvOptions,
  type SortRowsOptions,
  type SplitColumnOptions,
  type TrimOptions,
} from '../core/csv';

// Shared CSV Worker Action Contract and Dispatcher

/**
 * Central contract for every CSV operation.
 *
 * Keep tool-specific processing in core/csv.
 * This layer only defines and routes operations.
 */
export type CsvWorkerAction =
  | { type: 'parse'; rawText: string; options?: CsvParseOptions }
  | { type: 'detectDelimiter'; rawText: string; overrideDelimiter?: string }
  | { type: 'dedupe'; table: CsvTable; options: DedupeOptions }
  | { type: 'removeBlank'; table: CsvTable; mode: BlankRowMode }
  | { type: 'trim'; table: CsvTable; options: TrimOptions }
  | { type: 'findReplace'; table: CsvTable; options: FindReplaceOptions }
  | { type: 'sort'; table: CsvTable; options: SortRowsOptions }
  | { type: 'filterRows'; table: CsvTable; options: FilterRowsOptions }
  | { type: 'splitColumn'; table: CsvTable; options: SplitColumnOptions }
  | { type: 'mergeColumns'; table: CsvTable; options: MergeColumnsOptions }
  | { type: 'csvToJson'; table: CsvTable; options?: CsvToJsonOptions }
  | { type: 'jsonToCsv'; rawJson: string; options?: JsonToCsvOptions }
  | {
      type: 'compare';
      left: CsvTable;
      right: CsvTable;
      options: CsvCompareOptions;
    }
  | { type: 'join'; left: CsvTable; right: CsvTable; options: JoinCsvOptions }
  | { type: 'serialize'; table: CsvTable; options?: CsvExportOptions };

export interface CsvWorkerRequest {
  id: number;
  action: CsvWorkerAction;
}

export interface CsvWorkerResponse {
  id: number;
  result: OperationResult<unknown>;
}

/**
 * Compile-time exhaustiveness check.
 * Adding a new action requires adding its dispatcher implementation.
 */
function assertNever(action: never): never {
  throw new Error(`Unsupported CSV worker action: ${String(action)}`);
}

/**
 * Routes CSV operations to their existing core implementations.
 *
 * This function intentionally does not clone input tables or catch errors.
 * Error handling belongs to the execution layer:
 * - Main thread: csvWorkerClient
 * - Worker: csv.worker
 */
export function dispatchCsvWorkerAction(
  action: CsvWorkerAction,
): OperationResult<unknown> {
  switch (action.type) {
    case 'parse':
      return parseCsvText(action.rawText, action.options);

    case 'detectDelimiter':
      return detectCsvDelimiter(action.rawText, action.overrideDelimiter);

    case 'dedupe':
      return removeDuplicateRows(action.table, action.options);

    case 'removeBlank':
      return {
        ok: true,
        data: removeBlankRows(action.table, action.mode),
      };

    case 'trim':
      return trimCsvWhitespace(action.table, action.options);

    case 'findReplace':
      return findAndReplaceCsv(action.table, action.options);

    case 'sort':
      return sortCsvRows(action.table, action.options);

    case 'filterRows':
      return filterCsvRows(action.table, action.options);

    case 'splitColumn':
      return splitCsvColumn(action.table, action.options);

    case 'mergeColumns':
      return mergeCsvColumns(action.table, action.options);

    case 'csvToJson':
      return convertCsvToJson(action.table, action.options);

    case 'jsonToCsv':
      return convertJsonToCsv(action.rawJson, action.options);

    case 'compare':
      return compareCsvTables(action.left, action.right, action.options);

    case 'join':
      return joinCsvTables(action.left, action.right, action.options);

    case 'serialize':
      return {
        ok: true,
        data: serializeCsv(action.table, action.options),
      };

    default:
      return assertNever(action);
  }
}
