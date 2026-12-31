
// Text Utilities: URL Slug Generator & Adjustable Reading Time Calculator

export type SlugCasing = 'lower' | 'upper';

export interface SlugOptions {
  casing: SlugCasing;
  trimTrailingHyphens?: boolean;
}

export interface SlugResult {
  slug: string;
  characterCount: number;
  segmentCount: number;
}

export function generateUrlSlug(
  rawText: string,
  options: SlugOptions = { casing: 'lower' },
): SlugResult {
  if (rawText.length === 0) {
    return { slug: '', characterCount: 0, segmentCount: 0 };
  }

  // Normalize Unicode and remove accents before creating the slug.
  let normalized = rawText
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/-+/g, '-');

  if (options.trimTrailingHyphens ?? true) {
    normalized = normalized.replace(/^-+|-+$/g, '');
  }

  const slug =
    options.casing === 'upper'
      ? normalized.toUpperCase()
      : normalized.toLowerCase();

  // Count segments without allocating a split array.
  let segmentCount = 0;

  if (slug.length > 0) {
    segmentCount = 1;

    for (let i = 0; i < slug.length; i++) {
      if (slug[i] === '-') {
        segmentCount++;
      }
    }
  }

  return {
    slug,
    characterCount: slug.length,
    segmentCount,
  };
}

export interface ReadingTextStatistics {
  wordCount: number;
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  paragraphCount: number;
}

export interface ReadingTimeResult {
  wordCount: number;
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  paragraphCount: number;
  wordsPerMinute: number;
  totalSeconds: number;
  minutes: number;
  seconds: number;
  formattedTime: string;
}

export const DEFAULT_READING_WPM = 200;
export const MIN_READING_WPM = 50;
export const MAX_READING_WPM = 1000;

const WORD_TOKEN_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

type GraphemeSegment = {
  segment: string;
};

type GraphemeSegmenter = {
  segment(input: string): Iterable<GraphemeSegment>;
};

let cachedSegmenter: GraphemeSegmenter | null | undefined;

function getGraphemeSegmenter(): GraphemeSegmenter | null {
  if (cachedSegmenter === undefined) {
    const IntlWithSeg = Intl as unknown as {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: 'grapheme' },
      ) => GraphemeSegmenter;
    };

    cachedSegmenter = IntlWithSeg.Segmenter
      ? new IntlWithSeg.Segmenter(undefined, { granularity: 'grapheme' })
      : null;
  }

  return cachedSegmenter;
}

/**
 * Counts words, graphemes and paragraphs in one pass-oriented operation.
 * Does not create an array containing every matched word or a second
 * whitespace-stripped copy of the document.
 */
export function countReadingText(rawText: string): ReadingTextStatistics {
  if (rawText === '') {
    return {
      wordCount: 0,
      charactersWithSpaces: 0,
      charactersWithoutSpaces: 0,
      paragraphCount: 0,
    };
  }

  let wordCount = 0;

  WORD_TOKEN_REGEX.lastIndex = 0;

  while (WORD_TOKEN_REGEX.exec(rawText) !== null) {
    wordCount++;
  }

  let charactersWithSpaces = 0;
  let charactersWithoutSpaces = 0;

  const segmenter = getGraphemeSegmenter();

  if (segmenter) {
    for (const item of segmenter.segment(rawText)) {
      charactersWithSpaces++;

      if (!/^\s+$/u.test(item.segment)) {
        charactersWithoutSpaces++;
      }
    }
  } else {
  for (let i = 0; i < rawText.length; i++) {
    const character = rawText[i];

    if (character === undefined) continue;

    charactersWithSpaces++;

    if (!/^\s$/u.test(character)) {
      charactersWithoutSpaces++;
    }
  }
}

  // Count paragraphs as non-empty text blocks separated by blank lines.
  let paragraphCount = 0;
  let insideParagraph = false;
  let currentLineHasContent = false;

  for (let i = 0; i < rawText.length; i++) {
    const character = rawText[i];
    if (character === undefined) continue;
    if (character === '\r' || character === '\n') {
      if (!currentLineHasContent) {
        insideParagraph = false;
      }

      currentLineHasContent = false;

      if (character === '\r' && rawText[i + 1] === '\n') {
        i++;
      }

      continue;
    }

    if (!/\s/u.test(character)) {
      if (!insideParagraph) {
        paragraphCount++;
        insideParagraph = true;
      }

      currentLineHasContent = true;
    }
  }

  return {
    wordCount,
    charactersWithSpaces,
    charactersWithoutSpaces,
    paragraphCount,
  };
}

function clampReadingWpm(wordsPerMinute: number): number {
  return Math.min(
    MAX_READING_WPM,
    Math.max(
      MIN_READING_WPM,
      Number.isFinite(wordsPerMinute)
        ? Math.round(wordsPerMinute)
        : DEFAULT_READING_WPM,
    ),
  );
}

/**
 * Derives a reading-time estimate from already-calculated statistics.
 * This function is inexpensive and suitable for WPM slider updates.
 */
export function calculateDetailedReadingTimeFromStats(
  stats: ReadingTextStatistics,
  wordsPerMinute = DEFAULT_READING_WPM,
): ReadingTimeResult {
  const safeWpm = clampReadingWpm(wordsPerMinute);

  const totalSeconds =
    stats.wordCount === 0
      ? 0
      : Math.max(1, Math.round((stats.wordCount / safeWpm) * 60));

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  const formattedTime =
    totalSeconds === 0
      ? '0 min 0 sec'
      : minutes === 0
        ? `${seconds} sec`
        : seconds === 0
          ? `${minutes} min`
          : `${minutes} min ${seconds} sec`;

  return {
    ...stats,
    wordsPerMinute: safeWpm,
    totalSeconds,
    minutes,
    seconds,
    formattedTime,
  };
}

/**
 * Backward-compatible helper used by existing callers and tests.
 */
export function calculateDetailedReadingTime(
  rawText: string,
  wordsPerMinute = DEFAULT_READING_WPM,
): ReadingTimeResult {
  return calculateDetailedReadingTimeFromStats(
    countReadingText(rawText),
    wordsPerMinute,
  );
}