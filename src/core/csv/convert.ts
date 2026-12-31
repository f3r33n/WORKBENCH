
import type { OperationResult } from '../common/types';
import {
  buildUniqueHeaderKeys,
  getDelimiterLabel,
  getMaxColumnCount,
  isRowBlank,
} from './parser';
import type { CsvTable } from './types';

// CSV <-> JSON Conversion

export type CsvToJsonFormat = 'array-of-objects' | '2d-array';
export type NestedJsonPolicy = 'flatten-dot' | 'json-stringify' | 'reject-nested';

export interface CsvToJsonOptions {
  format?: CsvToJsonFormat;
  indent?: 0 | 2 | 4;
  skipBlankRows?: boolean;
}

export interface CsvToJsonResult {
  jsonText: string;
  recordCount: number;
  warnings: string[];
}

export interface JsonToCsvOptions {
  nestedPolicy?: NestedJsonPolicy;
  delimiter?: string;
}

export interface JsonToCsvResult {
  table: CsvTable;
  recordCount: number;
  warnings: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function createStringRecord(): Record<string, string> {
  return Object.create(null) as Record<string, string>;
}

/**
 * Converts a CsvTable into formatted JSON while preserving cell values as strings.
 */
export function convertCsvToJson(
  table: CsvTable,
  options: CsvToJsonOptions = {},
): OperationResult<CsvToJsonResult> {
  const format = options.format ?? 'array-of-objects';
  const indent = options.indent ?? 2;
  const skipBlankRows = options.skipBlankRows ?? true;

  const warnings: string[] = [];
  const maxCols = getMaxColumnCount(table);

  if (maxCols === 0) {
    return { ok: false, error: 'CSV table has no columns to convert.' };
  }

  const paddedHeaders = Array.from(
    { length: maxCols },
    (_, idx) => table.headers[idx] ?? '',
  );

  const {
    keys,
    usedFallbackForEmpty,
    disambiguatedDuplicates,
  } = buildUniqueHeaderKeys(paddedHeaders);

  if (usedFallbackForEmpty) {
    warnings.push(
      'Missing header names were assigned fallback keys (e.g. column_1).',
    );
  }

  if (disambiguatedDuplicates.length > 0) {
    warnings.push(
      `Duplicate headers (${Array.from(new Set(disambiguatedDuplicates)).join(', ')}) were suffixed to prevent overwriting JSON properties.`,
    );
  }

  if (format === '2d-array') {
    const matrix: string[][] = [keys];

    let recordCount = 0;

    for (const row of table.rows) {
      if (skipBlankRows && isRowBlank(row)) {
        continue;
      }

      matrix.push(row.map((cell) => String(cell)));
      recordCount += 1;
    }

    return {
      ok: true,
      data: {
        jsonText: JSON.stringify(matrix, null, indent),
        recordCount,
        warnings,
      },
    };
  }

  const objects: Record<string, string>[] = [];
  let hadRaggedRow = false;

  for (const row of table.rows) {
    if (skipBlankRows && isRowBlank(row)) {
      continue;
    }

    if (row.length !== maxCols) {
      hadRaggedRow = true;
    }

    const record = createStringRecord();

    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i] ?? `column_${i + 1}`;
      record[key] = row[i] ?? '';
    }

    objects.push(record);
  }

  if (hadRaggedRow) {
    warnings.push(
      'Some rows had fewer columns than headers; missing cells were exported as "".',
    );
  }

  return {
    ok: true,
    data: {
      jsonText: JSON.stringify(objects, null, indent),
      recordCount: objects.length,
      warnings,
    },
  };
}

/**
 * Visits the normalized fields of a JSON record without recursively
 * traversing nested objects.
 *
 * When includeValues is false, it discovers field names and validates
 * nested-value policies without creating serialized field values.
 */
function forEachNormalizedField(
  item: Record<string, unknown>,
  policy: NestedJsonPolicy,
  visitor: (key: string, value: string) => void,
  includeValues: boolean,
  flattenedPaths?: Set<string>,
  stringifiedFields?: Set<string>,
): void {
  const scalarToString = (value: unknown): string => {
    return value === null || value === undefined ? '' : String(value);
  };

  if (policy === 'reject-nested') {
    for (const key of Object.keys(item)) {
      const value = item[key];

      if (isPlainObject(value) || Array.isArray(value)) {
        throw new Error(
          `Nested value found at key "${key}". Choose "Flatten with dot notation" or "Serialize nested values as JSON" to preserve nested data.`,
        );
      }

      visitor(key, includeValues ? scalarToString(value) : '');
    }

    return;
  }

  if (policy === 'json-stringify') {
    for (const key of Object.keys(item)) {
      const value = item[key];
      const isNested = isPlainObject(value) || Array.isArray(value);

      if (isNested) {
        stringifiedFields?.add(key);
      }

      visitor(
        key,
        includeValues
          ? isNested
            ? JSON.stringify(value)
            : scalarToString(value)
          : '',
      );
    }

    return;
  }

  const stack: Array<{ key: string; value: unknown }> = [];
  const rootEntries = Object.entries(item);

  for (let i = rootEntries.length - 1; i >= 0; i -= 1) {
    const entry = rootEntries[i];

    if (entry) {
      stack.push({ key: entry[0], value: entry[1] });
    }
  }

  while (stack.length > 0) {
    const entry = stack.pop();

    if (!entry) {
      continue;
    }

    const { key, value } = entry;

    if (isPlainObject(value)) {
      const childEntries = Object.entries(value);

      if (childEntries.length === 0) {
        visitor(key, includeValues ? '{}' : '');
        flattenedPaths?.add(key);
        continue;
      }

      flattenedPaths?.add(key);

      for (let i = childEntries.length - 1; i >= 0; i -= 1) {
        const child = childEntries[i];

        if (child) {
          stack.push({
            key: `${key}.${child[0]}`,
            value: child[1],
          });
        }
      }

      continue;
    }

    if (Array.isArray(value)) {
      stringifiedFields?.add(key);
      visitor(key, includeValues ? JSON.stringify(value) : '');
      continue;
    }

    visitor(key, includeValues ? scalarToString(value) : '');
  }
}

/**
 * Converts a JSON array of objects into a string-preserving CsvTable.
 *
 * Uses two passes:
 * 1. Discover headers and validate records without building normalized
 *    row objects or serializing nested arrays.
 * 2. Build the final rows once.
 *
 * This avoids retaining a second full collection of normalized records
 * and avoids unnecessary serialization during header discovery.
 */
export function convertJsonToCsv(
  rawJson: string,
  options: JsonToCsvOptions = {},
): OperationResult<JsonToCsvResult> {
  if (typeof rawJson !== 'string' || rawJson.trim() === '') {
    return {
      ok: false,
      error: 'Paste JSON data or upload a .json file first.',
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';

    return {
      ok: false,
      error: `Invalid JSON: ${msg}`,
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      ok: false,
      error:
        'Expected a JSON array of objects (e.g. [{"name": "Ada", "id": "001"}]).',
    };
  }

  if (parsed.length === 0) {
    return {
      ok: false,
      error: 'JSON array is empty. At least one object record is required.',
    };
  }

  const nestedPolicy = options.nestedPolicy ?? 'flatten-dot';
  const delimiter = options.delimiter ?? ',';

  const flattenedPaths = new Set<string>();
  const stringifiedFields = new Set<string>();

  const headerOrder: string[] = [];
  const headerSet = new Set<string>();

  // First pass: discover headers and validate without building row maps.
  for (let i = 0; i < parsed.length; i += 1) {
    const item: unknown = parsed[i];

    if (!isPlainObject(item)) {
      return {
        ok: false,
        error: `Record at index ${i} is not a JSON object. JSON to CSV requires an array of objects.`,
      };
    }

    try {
      forEachNormalizedField(
        item,
        nestedPolicy,
        (key) => {
          if (!headerSet.has(key)) {
            headerSet.add(key);
            headerOrder.push(key);
          }
        },
        false,
        flattenedPaths,
        stringifiedFields,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to normalize JSON record.';

      return {
        ok: false,
        error: `Record ${i + 1}: ${message}`,
      };
    }
  }

  if (headerOrder.length === 0) {
    return {
      ok: false,
      error: 'All JSON objects are empty ({}) with no fields to export.',
    };
  }

  const warnings: string[] = [];

  if (flattenedPaths.size > 0) {
    warnings.push(
      `Nested objects were flattened using dot notation (${Array.from(flattenedPaths).slice(0, 5).join(', ')}${flattenedPaths.size > 5 ? ', ...' : ''}).`,
    );
  }

  if (stringifiedFields.size > 0) {
    warnings.push(
      `Nested values/arrays were preserved as JSON strings in: ${Array.from(stringifiedFields).slice(0, 5).join(', ')}.`,
    );
  }

  // Second pass: create each final CSV row once.
  const rows: string[][] = [];

  for (const item of parsed) {
    if (!isPlainObject(item)) {
      continue;
    }

    const rowMap = createStringRecord();

    try {
      forEachNormalizedField(
        item,
        nestedPolicy,
        (key, value) => {
          rowMap[key] = value;
        },
        true,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to normalize JSON record.';

      return {
        ok: false,
        error: message,
      };
    }

    rows.push(headerOrder.map((header) => rowMap[header] ?? ''));
  }

  return {
    ok: true,
    data: {
      table: {
        headers: headerOrder,
        rows,
        meta: {
          delimiter,
          delimiterLabel: getDelimiterLabel(delimiter),
          hadBom: false,
          lineEnding: '\n',
          hasHeaderRow: true,
          duplicateHeaders: [],
          missingHeaderIndices: [],
          inconsistentRowIndices: [],
          blankRowIndices: [],
          parseWarnings: warnings,
          totalRawRows: rows.length + 1,
        },
      },
      recordCount: rows.length,
      warnings,
    },
  };
}
