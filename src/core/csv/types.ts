// CSV Domain Types

export type KnownDelimiter = ',' | ';' | '\t' | '|';

export interface CsvParseOptions {
  delimiter?: string | 'auto';
  hasHeaderRow?: boolean;
}

export interface CsvParseMeta {
  delimiter: string;
  delimiterLabel: string;
  hadBom: boolean;
  lineEnding: '\n' | '\r\n';
  hasHeaderRow: boolean;
  duplicateHeaders: string[];
  missingHeaderIndices: number[];
  inconsistentRowIndices: number[];
  blankRowIndices: number[];
  parseWarnings: string[];
  totalRawRows: number;
}

export interface CsvTable {
  headers: string[];
  rows: string[][];
  meta: CsvParseMeta;
}

export interface CsvFormulaFinding {
  rowNumber: number; // 1-based (includes header as row 1 if applicable)
  columnName: string;
  value: string;
}

export interface CsvExportOptions {
  delimiter?: string;
  lineEnding?: '\n' | '\r\n';
  includeBom?: boolean;
  sanitizeFormulas?: boolean;
}

export interface DelimiterCandidate {
  delimiter: string;
  label: string;
  columnsDetected: number;
  consistentRows: number;
  totalRows: number;
  score: number;
}

export interface DelimiterDetectionResult {
  detectedDelimiter: string;
  label: string;
  confidence: 'high' | 'medium' | 'low';
  candidates: DelimiterCandidate[];
  previewTable: CsvTable;
}
