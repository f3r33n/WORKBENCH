
// Shared Types, Theme/Zoom Constants, and Result Contracts

export type OperationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; details?: string[] };

export type ThemeMode = 'light' | 'dark' | 'system';

export type CalculatorAngleUnit = 'deg' | 'rad';

export type ExportDelimiter = ',' | ';' | '\t' | '|';

export type ExportLineEnding = '\n' | '\r\n';

// Application zoom configuration
export const ZOOM_MIN_PERCENT = 75;
export const ZOOM_MAX_PERCENT = 150;
export const ZOOM_DEFAULT_PERCENT = 100;

export const ZOOM_STEPS = [
  75,
  80,
  90,
  100,
  110,
  120,
  130,
  140,
  150,
] as const;

// All persistent WORKBENCH preferences
export interface WorkbenchSettings {
  // Appearance
  themeMode: ThemeMode;
  zoomPercent: number;

  // CSV Export Preferences
  defaultExportDelimiter: ExportDelimiter;
  defaultLineEnding: ExportLineEnding;
  warnOnFormulaInjection: boolean;
  sanitizeFormulasOnExport: boolean;
  includeUtf8BomOnExport: boolean;

  // Tool Preferences
  calculatorAngleUnit: CalculatorAngleUnit;
}

// Central defaults used by initialization and reset
export const DEFAULT_WORKBENCH_SETTINGS: WorkbenchSettings = {
  themeMode: 'system',
  zoomPercent: ZOOM_DEFAULT_PERCENT,

  defaultExportDelimiter: ',',
  defaultLineEnding: '\n',
  warnOnFormulaInjection: true,
  sanitizeFormulasOnExport: false,
  includeUtf8BomOnExport: false,

  calculatorAngleUnit: 'deg',
};
