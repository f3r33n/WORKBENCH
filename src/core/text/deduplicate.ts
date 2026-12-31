import { detectLineEnding, splitLines } from './types';

// Tool 2: Remove Duplicate Lines (Comparison Normalization Separate From Output)

export type BlankLineHandling = 'preserve-all' | 'deduplicate' | 'remove-all';

export interface DeduplicateLinesOptions {
  keep: 'first' | 'last';
  caseSensitive?: boolean;
  trimForComparison?: boolean;
  blankLines?: BlankLineHandling;
}

export interface DeduplicateLinesResult {
  outputText: string;
  originalLineCount: number;
  resultingLineCount: number;
  removedDuplicateCount: number;
  removedBlankCount: number;
}

function buildLineKey(line: string, caseSensitive: boolean, trimForComparison: boolean): string {
  let key = trimForComparison ? line.trim() : line;
  if (!caseSensitive) {
    key = key.toLowerCase();
  }
  return key;
}

export function deduplicateTextLines(
  rawText: string,
  options: DeduplicateLinesOptions = { keep: 'first' },
): DeduplicateLinesResult {
  const lines = splitLines(rawText);
  if (lines.length === 0) {
    return {
      outputText: '',
      originalLineCount: 0,
      resultingLineCount: 0,
      removedDuplicateCount: 0,
      removedBlankCount: 0,
    };
  }

  const lineEnding = detectLineEnding(rawText);
  const caseSensitive = options.caseSensitive ?? true;
  const trimForComparison = options.trimForComparison ?? false;
  const blankMode: BlankLineHandling = options.blankLines ?? 'preserve-all';

  const seen = new Set<string>();
  const keepFlags = new Array<boolean>(lines.length).fill(false);
  let removedBlankCount = 0;
  let removedDuplicateCount = 0;

  if (options.keep === 'first') {
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i]!;
      const isBlank = line.trim() === '';

      if (isBlank && blankMode === 'remove-all') {
        removedBlankCount += 1;
        continue;
      }
      if (isBlank && blankMode === 'preserve-all') {
        keepFlags[i] = true;
        continue;
      }

      const key = buildLineKey(line, caseSensitive, trimForComparison);
      if (seen.has(key)) {
        removedDuplicateCount += 1;
      } else {
        seen.add(key);
        keepFlags[i] = true;
      }
    }
  } else {
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const line = lines[i]!;
      const isBlank = line.trim() === '';

      if (isBlank && blankMode === 'remove-all') {
        removedBlankCount += 1;
        continue;
      }
      if (isBlank && blankMode === 'preserve-all') {
        keepFlags[i] = true;
        continue;
      }

      const key = buildLineKey(line, caseSensitive, trimForComparison);
      if (seen.has(key)) {
        removedDuplicateCount += 1;
      } else {
        seen.add(key);
        keepFlags[i] = true;
      }
    }
  }

  // Retain exact original lines without altering whitespace or casing
  const retainedLines = lines.filter((_, idx) => keepFlags[idx]);

  return {
    outputText: retainedLines.join(lineEnding),
    originalLineCount: lines.length,
    resultingLineCount: retainedLines.length,
    removedDuplicateCount,
    removedBlankCount,
  };
}
