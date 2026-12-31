
import { detectLineEnding, splitLines } from './types';

// Tool 3: Stable Line Sorting (Alphabetical, Numeric, and Natural)

export type SortLinesMode = 'alphabetical' | 'numeric' | 'natural';
export type SortLinesDirection = 'asc' | 'desc';
export type SortBlankLineMode =
  | 'place-last'
  | 'place-first'
  | 'exclude'
  | 'preserve-positions';

export interface SortLinesOptions {
  mode: SortLinesMode;
  direction: SortLinesDirection;
  caseSensitive?: boolean;
  trimForComparison?: boolean;
  blankLines?: SortBlankLineMode;
}

export interface SortLinesResult {
  outputText: string;
  originalLineCount: number;
  resultingLineCount: number;
  nonNumericCount: number;
  removedBlankCount: number;
}

type NaturalChunk =
  | { isNum: true; numVal: string }
  | { isNum: false; strVal: string };

function tokenizeNatural(
  text: string,
): NaturalChunk[] {
  const tokens: NaturalChunk[] = [];
  const regex = /(\d+|\D+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const part = match[0];

    if (/^\d+$/.test(part)) {
      tokens.push({
        isNum: true,
        numVal: part.replace(/^0+(?=\d)/, ''),
      });
    } else {
      tokens.push({
        isNum: false,
        strVal: part,
      });
    }
  }

  return tokens;
}

function compareNumericStrings(a: string, b: string): number {
  if (a.length !== b.length) {
    return a.length - b.length;
  }

  return a < b ? -1 : a > b ? 1 : 0;
}

function compareNatural(
  aTokens: NaturalChunk[],
  bTokens: NaturalChunk[],
  collator: Intl.Collator,
): number {
  const len = Math.min(aTokens.length, bTokens.length);

  for (let i = 0; i < len; i++) {
    const a = aTokens[i]!;
    const b = bTokens[i]!;

    if (a.isNum && b.isNum) {
      const cmp = compareNumericStrings(a.numVal, b.numVal);

      if (cmp !== 0) return cmp;
    } else if (!a.isNum && !b.isNum) {
      const cmp = collator.compare(a.strVal, b.strVal);

      if (cmp !== 0) return cmp;
    } else {
      return a.isNum ? -1 : 1;
    }
  }

  return aTokens.length - bTokens.length;
}

function parseStrictNumeric(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');

  if (cleaned === '') return null;

  const num = Number(cleaned);

  return Number.isFinite(num) ? num : null;
}

export function sortTextLines(
  rawText: string,
  options: SortLinesOptions,
): SortLinesResult {
  const lines = splitLines(rawText);

  if (lines.length === 0) {
    return {
      outputText: '',
      originalLineCount: 0,
      resultingLineCount: 0,
      nonNumericCount: 0,
      removedBlankCount: 0,
    };
  }

  const lineEnding = detectLineEnding(rawText);
  const caseSensitive = options.caseSensitive ?? false;
  const trimForComparison = options.trimForComparison ?? true;
  const blankMode = options.blankLines ?? 'place-last';
  const dir = options.direction === 'asc' ? 1 : -1;

  const collator = new Intl.Collator(undefined, {
    sensitivity: caseSensitive ? 'variant' : 'base',
  });

  interface SortableLine {
    originalIndex: number;
    rawLine: string;
    compareText: string;
    numericValue: number | null;
    naturalTokens?: NaturalChunk[];
  }

  const nonBlank: SortableLine[] = [];
  const blankSlots: number[] = [];
  const blankStrings: string[] = [];

  let nonNumericCount = 0;

  lines.forEach((line, idx) => {
    if (line.trim() === '') {
      blankSlots.push(idx);
      blankStrings.push(line);
      return;
    }

    const compareText = trimForComparison ? line.trim() : line;

    let numericValue: number | null = null;
    let naturalTokens: NaturalChunk[] | undefined;

    if (options.mode === 'numeric') {
      numericValue = parseStrictNumeric(compareText);

      if (numericValue === null) {
        nonNumericCount++;
      }
    } else if (options.mode === 'natural') {
      naturalTokens = tokenizeNatural(compareText);
    }

    nonBlank.push({
      originalIndex: idx,
      rawLine: line,
      compareText,
      numericValue,
      naturalTokens,
    });
  });

  nonBlank.sort((a, b) => {
    let cmp: number;

    if (options.mode === 'numeric') {
      const aOk = a.numericValue !== null;
      const bOk = b.numericValue !== null;

      if (aOk && bOk) {
        cmp =
          a.numericValue! < b.numericValue!
            ? -1
            : a.numericValue! > b.numericValue!
              ? 1
              : 0;
      } else if (aOk !== bOk) {
        return aOk ? -1 : 1;
      } else {
        cmp = collator.compare(a.compareText, b.compareText);
      }
    } else if (options.mode === 'natural') {
      cmp = compareNatural(
        a.naturalTokens!,
        b.naturalTokens!,
        collator,
      );
    } else {
      cmp = collator.compare(a.compareText, b.compareText);
    }

    if (cmp !== 0) {
      return cmp * dir;
    }

    return a.originalIndex - b.originalIndex;
  });

  const sortedRaw = nonBlank.map((item) => item.rawLine);

  let finalLines: string[];
  let removedBlankCount = 0;

  if (blankMode === 'exclude') {
    finalLines = sortedRaw;
    removedBlankCount = blankStrings.length;
  } else if (blankMode === 'place-first') {
    finalLines = [...blankStrings, ...sortedRaw];
  } else if (blankMode === 'preserve-positions') {
    const blankSet = new Set(blankSlots);
    finalLines = [];

    let sortedCursor = 0;
    let blankCursor = 0;

    for (let i = 0; i < lines.length; i++) {
      if (blankSet.has(i)) {
        finalLines.push(blankStrings[blankCursor++]!);
      } else {
        finalLines.push(sortedRaw[sortedCursor++]!);
      }
    }
  } else {
    finalLines = [...sortedRaw, ...blankStrings];
  }

  return {
    outputText: finalLines.join(lineEnding),
    originalLineCount: lines.length,
    resultingLineCount: finalLines.length,
    nonNumericCount,
    removedBlankCount,
  };
}
