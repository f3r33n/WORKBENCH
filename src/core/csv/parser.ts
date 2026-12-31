
import Papa from 'papaparse';
import type { OperationResult } from '../common/types';
import type {
  CsvExportOptions,
  CsvFormulaFinding,
  CsvParseOptions,
  CsvTable,
} from './types';

export interface CsvFormulaScanSummary {
  totalFindings: number;
  findings: CsvFormulaFinding[];
}

// CSV File Import and Parsing

const CANDIDATE_DELIMITERS = [',', ';', '\t', '|'] as const;
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function getDelimiterLabel(delimiter: string): string {
  switch (delimiter) {
    case ',':
      return 'Comma (,)';
    case ';':
      return 'Semicolon (;)';
    case '\t':
      return 'Tab (\\t)';
    case '|':
      return 'Pipe (|)';
    default:
      return `Custom (${delimiter})`;
  }
}

/**
 * Strips a single trailing line ending so an EOF newline does not produce
 * a phantom blank row, while preserving intentional blank lines inside data.
 */
function trimSingleTrailingNewline(text: string): string {
  if (text.endsWith('\r\n')) {
    return text.slice(0, -2);
  }

  if (text.endsWith('\n') || text.endsWith('\r')) {
    return text.slice(0, -1);
  }

  return text;
}

export function isRowBlank(row: readonly string[]): boolean {
  return row.length === 0 || row.every((cell) => cell.trim() === '');
}

export function isRowStrictlyEmpty(row: readonly string[]): boolean {
  return row.length === 0 || row.every((cell) => cell === '');
}

/**
 * Computes the widest column count across headers and all rows so ragged rows
 * never lose trailing cells during table display or transformation.
 */
export function getMaxColumnCount(
  table: Pick<CsvTable, 'headers' | 'rows'>,
): number {
  let maxCols = table.headers.length;

  for (const row of table.rows) {
    if (row.length > maxCols) {
      maxCols = row.length;
    }
  }

  return maxCols;
}

/**
 * Produces deterministic, unique column keys for object conversion and UI selectors
 * without mutating the user's original header strings.
 */
export function buildUniqueHeaderKeys(headers: readonly string[]): {
  keys: string[];
  usedFallbackForEmpty: boolean;
  disambiguatedDuplicates: string[];
} {
  const seen = new Map<string, number>();
  const keys: string[] = [];
  const disambiguatedDuplicates: string[] = [];
  let usedFallbackForEmpty = false;

  for (let i = 0; i < headers.length; i += 1) {
    const raw = headers[i] ?? '';
    const base = raw.trim() === '' ? `column_${i + 1}` : raw;

    if (raw.trim() === '') {
      usedFallbackForEmpty = true;
    }

    const count = seen.get(base) ?? 0;

    if (count === 0) {
      seen.set(base, 1);
      keys.push(base);
    } else {
      const nextCount = count + 1;
      seen.set(base, nextCount);

      let candidate = `${base}_${nextCount}`;

      while (seen.has(candidate)) {
        candidate = `${candidate}_dup`;
      }

      seen.set(candidate, 1);
      keys.push(candidate);
      disambiguatedDuplicates.push(base);
    }
  }

  return { keys, usedFallbackForEmpty, disambiguatedDuplicates };
}

/**
 * Scores candidate delimiters across a sample of rows while respecting quoted fields.
 */
export function scoreDelimiterCandidates(rawText: string): Array<{
  delimiter: string;
  label: string;
  columnsDetected: number;
  consistentRows: number;
  totalRows: number;
  score: number;
}> {
  const cleanText = trimSingleTrailingNewline(
    rawText.startsWith('\uFEFF') ? rawText.slice(1) : rawText,
  );

  // Limit sample size for fast detection on large files.
  const sample = cleanText.slice(0, 64 * 1024);

  return CANDIDATE_DELIMITERS.map((delimiter) => {
    const parsed = Papa.parse<string[]>(sample, {
      delimiter,
      header: false,
      dynamicTyping: false,
      skipEmptyLines: true,
    });

    const rows = parsed.data;
    const totalRows = rows.length;

    if (totalRows === 0) {
      return {
        delimiter,
        label: getDelimiterLabel(delimiter),
        columnsDetected: 0,
        consistentRows: 0,
        totalRows: 0,
        score: 0,
      };
    }

    const firstRowCols = rows[0]?.length ?? 1;
    const counts = new Map<number, number>();

    for (const row of rows) {
      const len = row.length;
      counts.set(len, (counts.get(len) ?? 0) + 1);
    }

    let modalCols = firstRowCols;
    let modalCount = 0;

    for (const [cols, count] of counts.entries()) {
      if (count > modalCount) {
        modalCount = count;
        modalCols = cols;
      }
    }

    const hasQuoteError = parsed.errors.some((e) => e.type === 'Quotes');
    const consistencyRatio = modalCount / totalRows;

    // Prefer candidates that split into >1 columns consistently without quote errors.
    let score = 0;

    if (modalCols > 1 && !hasQuoteError) {
      score = consistencyRatio * 100 + Math.min(modalCols, 20);
    } else if (!hasQuoteError && delimiter === ',') {
      score = 1;
    }

    return {
      delimiter,
      label: getDelimiterLabel(delimiter),
      columnsDetected: modalCols,
      consistentRows: modalCount,
      totalRows,
      score: Number(score.toFixed(2)),
    };
  }).sort((a, b) => b.score - a.score);
}

/**
 * Parses raw CSV text into a string-preserving CsvTable using Papa Parse.
 * Dynamic typing is strictly disabled so leading zeros and IDs stay intact.
 */
export function parseCsvText(
  rawText: string,
  options: CsvParseOptions = {},
): OperationResult<CsvTable> {
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    return {
      ok: false,
      error: 'CSV input is empty. Paste CSV text or upload a file.',
    };
  }

  const hadBom = rawText.startsWith('\uFEFF');
  const withoutBom = hadBom ? rawText.slice(1) : rawText;
  const lineEnding: '\n' | '\r\n' = withoutBom.includes('\r\n') ? '\r\n' : '\n';
  const normalizedInput = trimSingleTrailingNewline(withoutBom);

  if (normalizedInput.trim() === '') {
    return {
      ok: false,
      error: 'CSV input contains only whitespace or BOM.',
    };
  }

  const hasHeaderRow = options.hasHeaderRow ?? true;
  let chosenDelimiter = options.delimiter ?? 'auto';

  if (chosenDelimiter === 'auto' || chosenDelimiter === '') {
    const candidates = scoreDelimiterCandidates(withoutBom);
    const best = candidates[0];
    chosenDelimiter = best && best.score > 1 ? best.delimiter : ',';
  }

  const parsed = Papa.parse<string[]>(normalizedInput, {
    delimiter: chosenDelimiter,
    header: false,
    dynamicTyping: false,
    skipEmptyLines: false,
  });

  // Fail clearly on malformed quote syntax instead of silently mangling rows.
  const fatalErrors = parsed.errors.filter(
    (err) =>
      err.type === 'Quotes' ||
      err.code === 'MissingQuotes' ||
      err.code === 'InvalidQuotes',
  );

  if (fatalErrors.length > 0) {
    const details = fatalErrors.slice(0, 5).map((err) => {
      const rowLabel =
        typeof err.row === 'number' ? `Row ${err.row + 1}` : 'Unknown row';

      return `${rowLabel}: ${err.message}`;
    });

    return {
      ok: false,
      error: 'Malformed CSV detected (unclosed or invalid quotation marks).',
      details,
    };
  }

  const allRows = parsed.data as string[][];

  if (allRows.length === 0) {
    return {
      ok: false,
      error: 'No rows could be parsed from the CSV input.',
    };
  }

  let headers: string[];
  let dataRows: string[][];

  if (hasHeaderRow) {
    headers = [...(allRows[0] ?? [])];
    dataRows = allRows.slice(1);
  } else {
    const maxCols = allRows.reduce(
      (max, row) => Math.max(max, row.length),
      0,
    );

    headers = Array.from(
      { length: maxCols },
      (_, idx) => `Column ${idx + 1}`,
    );

    dataRows = allRows;
  }

  // Inspect header integrity (duplicates & missing headers).
  const headerCounts = new Map<string, number>();
  const duplicateHeadersSet = new Set<string>();
  const missingHeaderIndices: number[] = [];

  headers.forEach((h, idx) => {
    if (h.trim() === '') {
      missingHeaderIndices.push(idx);
    } else {
      const prev = headerCounts.get(h) ?? 0;
      headerCounts.set(h, prev + 1);

      if (prev >= 1) {
        duplicateHeadersSet.add(h);
      }
    }
  });

  const duplicateHeaders = Array.from(duplicateHeadersSet);
  const expectedCols = headers.length;
  const inconsistentRowIndices: number[] = [];
  const blankRowIndices: number[] = [];

  dataRows.forEach((row, idx) => {
    const rowNumber = idx + 1;

    if (isRowBlank(row)) {
      blankRowIndices.push(rowNumber);
    } else if (row.length !== expectedCols) {
      inconsistentRowIndices.push(rowNumber);
    }
  });

  const parseWarnings: string[] = [];

  if (hadBom) {
    parseWarnings.push(
      'UTF-8 BOM was detected at the start of the file and stripped safely.',
    );
  }

  if (duplicateHeaders.length > 0) {
    parseWarnings.push(
      `Duplicate header names detected: ${duplicateHeaders.join(', ')}.`,
    );
  }

  if (missingHeaderIndices.length > 0) {
    parseWarnings.push(
      `Missing header name(s) at column(s): ${missingHeaderIndices
        .map((i) => i + 1)
        .join(', ')}.`,
    );
  }

  if (inconsistentRowIndices.length > 0) {
    const preview = inconsistentRowIndices.slice(0, 5).join(', ');
    const suffix =
      inconsistentRowIndices.length > 5
        ? ` (+${inconsistentRowIndices.length - 5} more)`
        : '';

    parseWarnings.push(
      `${inconsistentRowIndices.length} data row(s) have a different column count than the header (row ${preview}${suffix}).`,
    );
  }

  return {
    ok: true,
    data: {
      headers,
      rows: dataRows,
      meta: {
        delimiter: chosenDelimiter,
        delimiterLabel: getDelimiterLabel(chosenDelimiter),
        hadBom,
        lineEnding,
        hasHeaderRow,
        duplicateHeaders,
        missingHeaderIndices,
        inconsistentRowIndices,
        blankRowIndices,
        parseWarnings,
        totalRawRows: allRows.length,
      },
    },
  };
}

// CSV Formula Injection Detection and Serialization

export function isFormulaLikeValue(value: string): boolean {
  return FORMULA_PREFIX_REGEX.test(value);
}

export function sanitizeFormulaCell(value: string): string {
  return isFormulaLikeValue(value) ? `'${value}` : value;
}

/**
 * Scans headers and rows for cells that spreadsheet applications (Excel, Calc)
 * may interpret as executable formulas upon opening.
 */
export function scanFormulaInjection(table: CsvTable): CsvFormulaFinding[] {
  const findings: CsvFormulaFinding[] = [];

  for (let colIdx = 0; colIdx < table.headers.length; colIdx += 1) {
    const header = table.headers[colIdx] ?? '';

    if (isFormulaLikeValue(header)) {
      findings.push({
        rowNumber: 1,
        columnName: `Header ${colIdx + 1}`,
        value: header,
      });
    }
  }

  for (let rowIdx = 0; rowIdx < table.rows.length; rowIdx += 1) {
    const row = table.rows[rowIdx];

    if (!row) continue;

    for (let colIdx = 0; colIdx < row.length; colIdx += 1) {
      const cell = row[colIdx] ?? '';

      if (isFormulaLikeValue(cell)) {
        findings.push({
          rowNumber: rowIdx + 2,
          columnName: table.headers[colIdx] || `Column ${colIdx + 1}`,
          value: cell,
        });
      }
    }
  }

  return findings;
}

/**
 * Counts all formula-like cells while retaining only a small preview.
 * Intended for UI warnings that need a total count and a few examples.
 */
export function summarizeFormulaInjection(
  table: CsvTable,
  previewLimit = 4,
): CsvFormulaScanSummary {
  const limit = Number.isFinite(previewLimit)
    ? Math.max(0, Math.floor(previewLimit))
    : 4;

  const findings: CsvFormulaFinding[] = [];
  let totalFindings = 0;

  const addFinding = (finding: CsvFormulaFinding): void => {
    totalFindings += 1;

    if (findings.length < limit) {
      findings.push(finding);
    }
  };

  for (let colIdx = 0; colIdx < table.headers.length; colIdx += 1) {
    const header = table.headers[colIdx] ?? '';

    if (isFormulaLikeValue(header)) {
      addFinding({
        rowNumber: 1,
        columnName: `Header ${colIdx + 1}`,
        value: header,
      });
    }
  }

  for (let rowIdx = 0; rowIdx < table.rows.length; rowIdx += 1) {
    const row = table.rows[rowIdx];

    if (!row) continue;

    for (let colIdx = 0; colIdx < row.length; colIdx += 1) {
      const cell = row[colIdx] ?? '';

      if (!isFormulaLikeValue(cell)) continue;

      addFinding({
        rowNumber: rowIdx + 2,
        columnName: table.headers[colIdx] || `Column ${colIdx + 1}`,
        value: cell,
      });
    }
  }

  return { totalFindings, findings };
}

/**
 * Serializes a CsvTable back to RFC 4180 CSV using Papa.unparse.
 * Original cell values are preserved unless sanitizeFormulas is explicitly enabled.
 *
 * When sanitization is disabled, existing row arrays are reused to avoid
 * allocating a second copy of every row.
 */
export function serializeCsv(
  table: CsvTable,
  options: CsvExportOptions = {},
): string {
  const delimiter = options.delimiter ?? table.meta.delimiter ?? ',';
  const newline = options.lineEnding ?? table.meta.lineEnding ?? '\n';
  const sanitize = options.sanitizeFormulas ?? false;

  let matrix: string[][];

  if (sanitize) {
    // Sanitization changes cell values, so create sanitized rows.
    matrix = [];

    if (table.meta.hasHeaderRow) {
      matrix.push(table.headers.map(sanitizeFormulaCell));
    }

    for (const row of table.rows) {
      matrix.push(row.map(sanitizeFormulaCell));
    }
  } else if (table.meta.hasHeaderRow) {
    // Reuse existing row arrays; create only the outer array.
    matrix = [table.headers, ...table.rows];
  } else {
    // No header: pass the existing rows directly.
    matrix = table.rows;
  }

  const csvBody = Papa.unparse(matrix, {
    delimiter,
    newline,
    quotes: false,
    escapeChar: '"',
    quoteChar: '"',
  });

  return options.includeBom ? `\uFEFF${csvBody}` : csvBody;
}
