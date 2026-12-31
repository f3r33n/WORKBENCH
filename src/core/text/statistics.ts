

// Tool 5: Word, Character, Paragraph, and Reading-Time Statistics

export interface TextStatistics {
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  wordCount: number;
  lineCount: number;
  paragraphCount: number;
  averageWordLength: number;
  estimatedReadingMinutes: number;
  estimatedReadingLabel: string;
  wordsPerMinute: number;
  wordRuleDescription: string;
}

const WORD_TOKEN_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

const WORD_RULE_DESCRIPTION =
  'Words are counted as Unicode letter/number sequences (with internal apostrophes or hyphens); standalone punctuation is excluded.';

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

function countGraphemes(text: string): number {
  const segmenter = getGraphemeSegmenter();

  if (segmenter) {
    let count = 0;

    for (const _segment of segmenter.segment(text)) {
      count++;
    }

    return count;
  }

  let count = 0;

  for (const _character of text) {
    count++;
  }

  return count;
}

export function formatReadingEstimate(
  wordCount: number,
  wordsPerMinute: number,
): { minutes: number; label: string } {
  if (wordCount === 0) {
    return { minutes: 0, label: '0 sec (estimate)' };
  }

  const safeWpm = Math.max(
    50,
    Number.isFinite(wordsPerMinute) ? wordsPerMinute : 200,
  );

  const totalSeconds = Math.max(
    1,
    Math.round((wordCount / safeWpm) * 60),
  );

  if (totalSeconds < 60) {
    return {
      minutes: totalSeconds / 60,
      label: `~${totalSeconds} sec (est.)`,
    };
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (seconds === 0) {
    return {
      minutes,
      label: `~${minutes} min (est.)`,
    };
  }

  return {
    minutes: Number((totalSeconds / 60).toFixed(1)),
    label: `~${minutes}m ${seconds}s (est.)`,
  };
}

const EMPTY_STATISTICS: TextStatistics = {
  charactersWithSpaces: 0,
  charactersWithoutSpaces: 0,
  wordCount: 0,
  lineCount: 0,
  paragraphCount: 0,
  averageWordLength: 0,
  estimatedReadingMinutes: 0,
  estimatedReadingLabel: '0 sec (estimate)',
  wordsPerMinute: 200,
  wordRuleDescription: WORD_RULE_DESCRIPTION,
};

export function computeTextStatistics(
  rawText: string,
  wordsPerMinute = 200,
): TextStatistics {
  if (rawText.length === 0) {
    return {
      ...EMPTY_STATISTICS,
      wordsPerMinute,
    };
  }

  const segmenter = getGraphemeSegmenter();

  // Count characters directly from the original text.
  // Do not create a second whitespace-stripped document.
  let charactersWithSpaces = 0;
  let charactersWithoutSpaces = 0;

  if (segmenter) {
    for (const item of segmenter.segment(rawText)) {
      charactersWithSpaces++;

      if (!/^\s+$/u.test(item.segment)) {
        charactersWithoutSpaces++;
      }
    }
  } else {
    for (const character of rawText) {
      charactersWithSpaces++;

      if (!/\s/u.test(character)) {
        charactersWithoutSpaces++;
      }
    }
  }

  // Count words and average word length without building a word array.
  let wordCount = 0;
  let totalWordCharacters = 0;

  WORD_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;

  while ((match = WORD_TOKEN_REGEX.exec(rawText)) !== null) {
    wordCount++;
    totalWordCharacters += countGraphemes(match[0]);
  }

  // Count lines and paragraphs in one pass.
  // CRLF is treated as one line break; standalone CR and LF also work.
  let lineCount = 1;
  let paragraphCount = 0;
  let insideParagraph = false;
  let currentLineHasContent = false;

  for (let i = 0; i < rawText.length; i++) {
    const character = rawText[i];

    if (character === undefined) continue;

    if (character === '\r' || character === '\n') {
      lineCount++;

      if (character === '\r' && rawText[i + 1] === '\n') {
        i++;
      }

      if (!currentLineHasContent) {
        insideParagraph = false;
      }

      currentLineHasContent = false;
      continue;
    }

    if (!/\s/u.test(character)) {
      currentLineHasContent = true;

      if (!insideParagraph) {
        paragraphCount++;
        insideParagraph = true;
      }
    }
  }

  const averageWordLength =
    wordCount > 0
      ? Number((totalWordCharacters / wordCount).toFixed(1))
      : 0;

  const reading = formatReadingEstimate(wordCount, wordsPerMinute);

  return {
    charactersWithSpaces,
    charactersWithoutSpaces,
    wordCount,
    lineCount,
    paragraphCount,
    averageWordLength,
    estimatedReadingMinutes: reading.minutes,
    estimatedReadingLabel: reading.label,
    wordsPerMinute,
    wordRuleDescription: WORD_RULE_DESCRIPTION,
  };
}
