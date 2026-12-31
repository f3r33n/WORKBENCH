// Workbench Navigation & Studio Route Definitions

export type CategoryId =
  | 'csv'
  | 'json'
  | 'password'
  | 'text'
  | 'dev'
  | 'quick'
  | 'converters'
  | 'calculator'
  | 'calculators'
  | 'time';

export type CsvToolId =
  | 'viewer-editor'
  | 'remove-duplicates'
  | 'remove-blank-rows'
  | 'trim-whitespace'
  | 'find-replace'
  | 'sort-rows'
  | 'filter-rows'
  | 'split-columns'
  | 'merge-columns'
  | 'csv-to-json'
  | 'json-to-csv'
  | 'csv-comparison'
  | 'join-csv'
  | 'delimiter-detection'
  | 'csv-validator';

export type JsonToolId =
  | 'formatter'
  | 'minifier'
  | 'validator'
  | 'compare'
  | 'search'
  | 'to-typescript'
  | 'json-path'
  | 'json-schema'
  | 'yaml-json';

export type TextToolId =
  | 'text-diff'
  | 'remove-duplicate-lines'
  | 'sort-lines'
  | 'case-converter'
  | 'word-counter'
  | 'regex-tester'
  | 'extract-emails-urls'
  | 'text-find-replace'
  | 'text-to-slug'
  | 'reading-time'
  | 'text-editor';

export type DevToolId =
  | 'url-encoder'
  | 'base64-codec'
  | 'html-escape'
  | 'sql-formatter'
  | 'jwt-decoder'
  | 'hash-generator';

export type QuickUtilityId =
  | 'uuid-generator'
  | 'lorem-ipsum'
  | 'random-number'
  | 'timestamp-converter';

export type ConverterToolId = 'number-to-words' | 'roman-numeral' | 'unit-converter';

export type CalculatorToolId =
  | 'percentage'
  | 'age'
  | 'date-difference'
  | 'discount'
  | 'tip'
  | 'gst';

export type TimeToolId = 'stopwatch' | 'countdown';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'settings' }
  | { kind: 'csv-studio' }
  | { kind: 'csv-tool'; toolId: CsvToolId }
  | { kind: 'json-studio' }
  | { kind: 'json-tool'; toolId: JsonToolId }
  | { kind: 'password-generator' }
  | { kind: 'text-studio' }
  | { kind: 'text-tool'; toolId: TextToolId }
  | { kind: 'dev-studio' }
  | { kind: 'dev-tool'; toolId: DevToolId }
  | { kind: 'quick-studio' }
  | { kind: 'quick-tool'; toolId: QuickUtilityId }
  | { kind: 'converter-studio' }
  | { kind: 'converter-tool'; toolId: ConverterToolId }
  | { kind: 'calculator' }
  | { kind: 'calculators-hub' }
  | { kind: 'calculator-tool'; toolId: CalculatorToolId }
  | { kind: 'time-studio' }
  | { kind: 'time-tool'; toolId: TimeToolId };

export interface ToolNavItem<TId extends string = string> {
  id: TId;
  title: string;
  shortDescription: string;
  badge?: string;
}

export type CsvToolNavItem = ToolNavItem<CsvToolId>;
export type JsonToolNavItem = ToolNavItem<JsonToolId>;
export type TextToolNavItem = ToolNavItem<TextToolId>;
export type DevToolNavItem = ToolNavItem<DevToolId>;
export type QuickUtilityNavItem = ToolNavItem<QuickUtilityId>;
export type ConverterToolNavItem = ToolNavItem<ConverterToolId>;
export type CalculatorToolNavItem = ToolNavItem<CalculatorToolId>;
export type TimeToolNavItem = ToolNavItem<TimeToolId>;

export interface CategoryNavConfig {
  id: CategoryId;
  title: string;
  description: string;
  expandable: boolean;
  statusLabel: string;
  isReady: boolean;
  actionLabel: string;
  plannedTools: string[];
}

export const CSV_TOOL_ITEMS: CsvToolNavItem[] = [
  {
    id: 'viewer-editor',
    title: 'CSV Viewer & Editor',
    shortDescription: 'Inspect, edit cells, add or remove rows and columns, and export safely.',
  },
  {
    id: 'remove-duplicates',
    title: 'Remove Duplicate Rows',
    shortDescription: 'Match exact rows or key columns and keep the first or last occurrence.',
  },
  {
    id: 'remove-blank-rows',
    title: 'Remove Blank Rows',
    shortDescription: 'Clear empty or whitespace-only rows while preserving valid records.',
  },
  {
    id: 'trim-whitespace',
    title: 'Trim Whitespace',
    shortDescription: 'Strip edge spaces and optionally collapse extra internal spaces.',
  },
  {
    id: 'find-replace',
    title: 'Find & Replace',
    shortDescription: 'Search and replace across columns with literal or validated regex matching.',
  },
  {
    id: 'sort-rows',
    title: 'Sort Rows',
    shortDescription: 'Order rows by text, numbers, or dates while preserving raw values.',
  },
  {
    id: 'filter-rows',
    title: 'Filter Rows',
    shortDescription: 'Keep rows that match one or more conditions using AND or OR logic.',
  },
  {
    id: 'split-columns',
    title: 'Split Columns',
    shortDescription: 'Break one column into named columns using a chosen delimiter.',
  },

  {
    id: 'merge-columns',
    title: 'Merge Columns',
    shortDescription: 'Combine multiple columns with a separator into a new output column.',
  },
  {
    id: 'csv-to-json',
    title: 'CSV to JSON',
    shortDescription: 'Convert CSV records to JSON arrays while keeping values as strings.',
  },
  {
    id: 'json-to-csv',
    title: 'JSON to CSV',
    shortDescription: 'Convert JSON object arrays into CSV with explicit nested-data handling.',
  },
  {
    id: 'csv-comparison',
    title: 'CSV Comparison',
    shortDescription: 'Compare two CSV datasets by key column or row position to spot diffs.',
  },
  {
    id: 'join-csv',
    title: 'Join CSV Files',
    shortDescription: 'Join two CSV datasets using matching key columns with inner, left, right, or full joins.',
  },
  {
    id: 'delimiter-detection',
    title: 'Delimiter Detection',
    shortDescription: 'Detect comma, semicolon, tab, or pipe delimiters and override manually.',
  },
  {
    id: 'csv-validator',
    title: 'CSV Validator',
    shortDescription: 'Check CSV structure, headers, row consistency, blank rows, and formula-injection risks.',
  },
];

export const JSON_TOOL_ITEMS: JsonToolNavItem[] = [
  {
    id: 'formatter',
    title: 'JSON Formatter',
    shortDescription: 'Pretty-print compact or messy JSON with 2 spaces, 4 spaces, or tabs.',
  },
  {
    id: 'minifier',
    title: 'JSON Minifier',
    shortDescription: 'Strip formatting whitespace while preserving values and byte-saving metrics.',
  },
  {
    id: 'validator',
    title: 'JSON Validator',
    shortDescription: 'Check JSON syntax with line/column locations and clear repair hints.',
  },
  {
    id: 'compare',
    title: 'JSON Compare',
    shortDescription: 'Compare two JSON documents structurally for additions, removals, and changes.',
  },
  {
    id: 'search',
    title: 'JSON Search',
    shortDescription: 'Search deeply across keys, strings, numbers, and booleans with JSON paths.',
  },
  {
    id: 'to-typescript',
    title: 'JSON to TypeScript',
    shortDescription: 'Generate readable TypeScript interfaces and types from sample JSON.',
  },
  {
    id: 'json-path',
    title: 'JSONPath Tester',
    shortDescription: 'Query nested JSON with property selection, wildcards, recursive descent, indexes, and slices.',
  },
  {
    id: 'json-schema',
    title: 'JSON Schema Validator',
    shortDescription: 'Validate JSON documents against a schema, including required fields, types, nested properties, and array items.',
  },
  {
    id: 'yaml-json',
    title: 'YAML / JSON Converter',
    shortDescription: 'Convert between YAML and JSON locally, with support for nested data, arrays, and scalar values.',
  },
];

export const TEXT_TOOL_ITEMS: TextToolNavItem[] = [
  {
    id: 'text-diff',
    title: 'Text Diff',
    shortDescription: 'Compare two text blocks line by line to inspect additions, removals, and edits.',
  },
  {
    id: 'remove-duplicate-lines',
    title: 'Remove Duplicate Lines',
    shortDescription: 'Deduplicate repeated lines keeping first or last while preserving formatting.',
  },
  {
    id: 'sort-lines',
    title: 'Sort Lines',
    shortDescription: 'Sort lines alphabetically, numerically, or naturally with stable ordering.',
  },
  {
    id: 'case-converter',
    title: 'Case Converter',
    shortDescription: 'Convert text across 9 writing and programming casing formats.',
  },
  {
    id: 'word-counter',
    title: 'Word & Character Counter',
    shortDescription: 'Count characters, words, lines, paragraphs, and estimated reading time.',
  },
  {
    id: 'regex-tester',
    title: 'Regex Tester',
    shortDescription: 'Test patterns, flags, capture groups, and replacements with worker timeouts.',
  },
  {
    id: 'extract-emails-urls',
    title: 'Extract Emails & URLs',
    shortDescription: 'Extract email addresses and HTTP/HTTPS links with deduplication options.',
  },
  {
    id: 'text-find-replace',
    title: 'Find & Replace',
    shortDescription: 'Preview matches and replace first or all occurrences with literal or regex mode.',
  },
  {
    id: 'text-to-slug',
    title: 'Text to Slug',
    shortDescription: 'Normalize titles and text into clean lowercase or uppercase URL-friendly slugs.',
  },
  {
    id: 'reading-time',
    title: 'Reading Time Calculator',
    shortDescription: 'Count words and characters and estimate reading time with adjustable WPM.',
  },
  {
    id: 'text-editor',
    title: 'Text Editor',
    shortDescription: 'Write, edit, find, and replace text with local file import and export.',
  },
];

export const DEV_TOOL_ITEMS: DevToolNavItem[] = [
  {
    id: 'url-encoder',
    title: 'URL Encoder / Decoder',
    shortDescription: 'Encode or decode URL components and full URLs with explicit reserved-character handling.',
  },
  {
    id: 'base64-codec',
    title: 'Base64 Encoder / Decoder',
    shortDescription: 'UTF-8 safe Base64 and Base64URL encoding/decoding with validation and byte counts.',
  },
  {
    id: 'html-escape',
    title: 'HTML Escape / Unescape',
    shortDescription: 'Escape sensitive characters and safely decode HTML named or numeric entities without execution.',
  },
  {
    id: 'sql-formatter',
    title: 'SQL Formatter',
    shortDescription: 'Format or minify SQL queries while preserving string literals, quoted identifiers, and comments.',
  },
  {
    id: 'jwt-decoder',
    title: 'JWT Decoder',
    shortDescription: 'Inspect JWT header, payload claims, expiration timing, and raw signature locally (no verification).',
  },
  {
    id: 'hash-generator',
    title: 'Hash Generator',
    shortDescription: 'Compute local SHA-256, SHA-384, and SHA-512 cryptographic digests via Web Crypto API.',
  },
];

export const QUICK_UTILITY_ITEMS: QuickUtilityNavItem[] = [
  {
    id: 'uuid-generator',
    title: 'UUID Generator',
    shortDescription: 'Generate single or batch UUID v4 identifiers securely using the native Web Crypto API.',
  },
  {
    id: 'lorem-ipsum',
    title: 'Lorem Ipsum Generator',
    shortDescription: 'Create configurable placeholder words, sentences, or paragraphs locally.',
  },
  {
    id: 'random-number',
    title: 'Random Number Generator',
    shortDescription: 'Generate cryptographically unbiased integers or precision decimals in any range.',
  },
  {
    id: 'timestamp-converter',
    title: 'Timestamp Converter',
    shortDescription: 'Convert between Unix seconds/milliseconds and readable UTC/local ISO dates.',
  },
];

export const CONVERTER_TOOL_ITEMS: ConverterToolNavItem[] = [
  {
    id: 'number-to-words',
    title: 'Number to Words',
    shortDescription: 'Convert whole, negative, large, and decimal numbers into written English words.',
  },
  {
    id: 'roman-numeral',
    title: 'Roman Numeral Converter',
    shortDescription: 'Convert between integers (1–3999) and strictly validated Roman numerals.',
  },
  {
    id: 'unit-converter',
    title: 'Unit Conversion Calculator',
    shortDescription: 'Convert length, mass, temperature, area, volume, speed, and time units instantly.',
  },
];

export const CALCULATOR_TOOL_ITEMS: CalculatorToolNavItem[] = [
  {
    id: 'percentage',
    title: 'Percentage Calculator',
    shortDescription: 'Compute X% of Y, ratios, percentage increase/decrease, and percentage difference.',
  },
  {
    id: 'age',
    title: 'Age Calculator',
    shortDescription: 'Calculate exact age in years, months, days, and total days lived across leap years.',
  },
  {
    id: 'date-difference',
    title: 'Date Difference Calculator',
    shortDescription: 'Find calendar years, months, days, and weeks between any two dates in either order.',
  },
  {
    id: 'discount',
    title: 'Discount Calculator',
    shortDescription: 'Compute savings, final price, and effective rates for single or stacked discounts.',
  },
  {
    id: 'tip',
    title: 'Tip Calculator',
    shortDescription: 'Calculate tip amount, total bill, and equal split amounts per person.',
  },
  {
    id: 'gst',
    title: 'GST Calculator',
    shortDescription: 'Add or remove tax, calculate inclusive and exclusive amounts, and use Indian GST presets.',
  },
];

export const TIME_TOOL_ITEMS: TimeToolNavItem[] = [
  {
    id: 'stopwatch',
    title: 'Stopwatch',
    shortDescription: 'Drift-free stopwatch with start, pause, resume, reset, and lap split recording.',
  },
  {
    id: 'countdown',
    title: 'Countdown Timer',
    shortDescription: 'Hours/minutes/seconds countdown with pause, resume, completion alert, and optional chime.',
  },
];

export const MAIN_CATEGORIES: CategoryNavConfig[] = [
  {
    id: 'csv',
    title: 'CSV Tools',
    description: 'Clean, edit, compare, and convert CSV tables locally with full data integrity.',
    expandable: true,
    statusLabel: 'Phase 1 • 15 Tools Ready',
    isReady: true,
    actionLabel: 'Open 15 CSV Tools',
    plannedTools: CSV_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'json',
    title: 'JSON Tools',
    description: 'Format, validate, inspect, compare, search, query, convert YAML and JSON, and generate TypeScript types.',
    expandable: true,
    statusLabel: '10 Tools Ready',
    isReady: true,
    actionLabel: 'Open 10 JSON Tools',
    plannedTools: JSON_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'password',
    title: 'Password Generator',
    description: 'Generate strong cryptographic passwords locally using Web Crypto APIs.',
    expandable: false,
    statusLabel: 'Phase 5 • Ready',
    isReady: true,
    actionLabel: 'Open Password Generator',
    plannedTools: ['Password Generator'],
  },
  {
    id: 'text',
    title: 'Text Tools',
    description: 'Edit, compare, clean, sort, convert, search, and analyze text locally.',
    expandable: true,
    statusLabel: '11 Tools Ready',
    isReady: true,
    actionLabel: 'Open 11 Text Tools',
    plannedTools: TEXT_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'dev',
    title: 'Developer Utilities',
    description: 'Developer-focused tools for URL encoding, Base64, HTML, SQL, JWT, and hashes.',
    expandable: true,
    statusLabel: '6 Tools Ready',
    isReady: true,
    actionLabel: 'Open 6 Developer Utilities',
    plannedTools: DEV_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'quick',
    title: 'Quick Utilities',
    description: 'Everyday utilities for UUIDs, placeholder text, random numbers, and timestamps.',
    expandable: true,
    statusLabel: '4 Tools Ready',
    isReady: true,
    actionLabel: 'Open 4 Quick Utilities',
    plannedTools: QUICK_UTILITY_ITEMS.map((t) => t.title),
  },
  {
    id: 'converters',
    title: 'Converters',
    description: 'Convert numbers into words, Roman numerals, and common measurement units.',
    expandable: true,
    statusLabel: '3 Tools Ready',
    isReady: true,
    actionLabel: 'Open 3 Converters',
    plannedTools: CONVERTER_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'calculator',
    title: 'Calculator',
    description: 'Basic and scientific calculations with memory, history, and keyboard support.',
    expandable: false,
    statusLabel: 'Basic & Scientific',
    isReady: true,
    actionLabel: 'Open Calculator',
    plannedTools: ['Calculator'],
  },
  {
    id: 'calculators',
    title: 'Calculators',
    description: 'Percentage, age, date difference, discount, tip, and GST calculators.',
    expandable: true,
    statusLabel: '6 Calculators Ready',
    isReady: true,
    actionLabel: 'Open 6 Calculators',
    plannedTools: CALCULATOR_TOOL_ITEMS.map((t) => t.title),
  },
  {
    id: 'time',
    title: 'Time Tools',
    description: 'Track elapsed time, record laps, and run countdown timers with precise timekeeping.',
    expandable: true,
    statusLabel: '2 Tools Ready',
    isReady: true,
    actionLabel: 'Open 2 Time Tools',
    plannedTools: TIME_TOOL_ITEMS.map((t) => t.title),
  },
];

export function getCsvToolItem(toolId: CsvToolId): CsvToolNavItem {
  return CSV_TOOL_ITEMS.find((item) => item.id === toolId) ?? CSV_TOOL_ITEMS[0]!;
}

export function getJsonToolItem(toolId: JsonToolId): JsonToolNavItem {
  return JSON_TOOL_ITEMS.find((item) => item.id === toolId) ?? JSON_TOOL_ITEMS[0]!;
}

export function getTextToolItem(toolId: TextToolId): TextToolNavItem {
  return TEXT_TOOL_ITEMS.find((item) => item.id === toolId) ?? TEXT_TOOL_ITEMS[0]!;
}

export function getDevToolItem(toolId: DevToolId): DevToolNavItem {
  return DEV_TOOL_ITEMS.find((item) => item.id === toolId) ?? DEV_TOOL_ITEMS[0]!;
}

export function getQuickUtilityItem(toolId: QuickUtilityId): QuickUtilityNavItem {
  return QUICK_UTILITY_ITEMS.find((item) => item.id === toolId) ?? QUICK_UTILITY_ITEMS[0]!;
}

export function getConverterToolItem(toolId: ConverterToolId): ConverterToolNavItem {
  return CONVERTER_TOOL_ITEMS.find((item) => item.id === toolId) ?? CONVERTER_TOOL_ITEMS[0]!;
}

export function getCalculatorToolItem(toolId: CalculatorToolId): CalculatorToolNavItem {
  return CALCULATOR_TOOL_ITEMS.find((item) => item.id === toolId) ?? CALCULATOR_TOOL_ITEMS[0]!;
}

export function getTimeToolItem(toolId: TimeToolId): TimeToolNavItem {
  return TIME_TOOL_ITEMS.find((item) => item.id === toolId) ?? TIME_TOOL_ITEMS[0]!;
}
