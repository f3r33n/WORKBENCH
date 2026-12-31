
import type { OperationResult } from '../common/types';

// Quick Utility 2: Configurable Lorem Ipsum Placeholder Text Generator

export type LoremUnit = 'paragraphs' | 'sentences' | 'words';

export const LOREM_LIMITS: Record<LoremUnit, { min: number; max: number }> = {
  paragraphs: { min: 1, max: 25 },
  sentences: { min: 1, max: 100 },
  words: { min: 1, max: 500 },
};

export interface LoremOptions {
  unit: LoremUnit;
  quantity: number;
  startWithClassicIntro: boolean;
  seedOffset?: number;
}

export interface LoremResult {
  outputText: string;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
}

const CLASSIC_FIRST_SENTENCE =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

const CLASSIC_SENTENCES: string[] = [
  CLASSIC_FIRST_SENTENCE,
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus, nulla gravida orci a odio.',
  'Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.',
  'Integer in mauris eu nibh euismod gravida.',
  'Duis ac tellus et risus vulputate vehicula.',
  'Donec lobortis risus a elit, etiam tempor.',
  'Ut ullamcorper, ligula eu tempor congue, eros est euismod turpis, id tincidunt sapien risus a quam.',
  'Maecenas fermentum consequat mi, donec fermentum.',
  'Pellentesque malesuada nulla a mi, duis sapien sem, aliquet nec, commodo eget, consequat quis, neque.',
  'Aliquam faucibus, elit ut dictum aliquet, felis nisl adipiscing sapien, sed malesuada diam lacus eget erat.',
  'Cras mollis scelerisque nunc, nulla facilisi.',
  'Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos hymenaeos.',
];

const CLASSIC_WORDS = CLASSIC_SENTENCES.join(' ')
  .toLowerCase()
  .replace(/[.,]/g, '')
  .split(/\s+/)
  .filter(Boolean);

function buildSentenceList(
  count: number,
  startWithClassic: boolean,
  offset: number,
): string[] {
  const result: string[] = [];
  const remainingPoolLength = CLASSIC_SENTENCES.length - 1;

  for (let i = 0; i < count; i += 1) {
    if (i === 0 && startWithClassic) {
      result.push(CLASSIC_FIRST_SENTENCE);
      continue;
    }

    if (startWithClassic && remainingPoolLength > 0) {
      const index = 1 + ((i - 1 + offset) % remainingPoolLength);
      result.push(CLASSIC_SENTENCES[index]!);
      continue;
    }

    const index = (i + offset) % CLASSIC_SENTENCES.length;
    result.push(CLASSIC_SENTENCES[index]!);
  }

  return result;
}

function countWords(text: string): number {
  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return 0;
  }

  return trimmed.replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean).length;
}

export function generateLoremIpsum(
  options: LoremOptions,
): OperationResult<LoremResult> {
  // Protect against invalid values arriving from JavaScript or untyped callers.
  if (
    !options ||
    typeof options !== 'object' ||
    !Object.hasOwn(LOREM_LIMITS, options.unit)
  ) {
    return {
      ok: false,
      error: 'Please select a valid generation type.',
    };
  }

  if (typeof options.startWithClassicIntro !== 'boolean') {
    return {
      ok: false,
      error: 'The classic introduction setting must be enabled or disabled.',
    };
  }

  const limits = LOREM_LIMITS[options.unit];

  if (
    !Number.isSafeInteger(options.quantity) ||
    options.quantity < limits.min ||
    options.quantity > limits.max
  ) {
    return {
      ok: false,
      error: `Quantity for ${options.unit} must be a whole number between ${limits.min} and ${limits.max}.`,
    };
  }

  const offset =
    typeof options.seedOffset === 'number' &&
    Number.isSafeInteger(options.seedOffset)
      ? Math.max(0, options.seedOffset)
      : 0;

  let outputText: string;
  let paragraphCount: number;
  let sentenceCount: number;

  if (options.unit === 'words') {
    const words: string[] = [];

    for (let i = 0; i < options.quantity; i += 1) {
      if (options.startWithClassicIntro && i < CLASSIC_WORDS.length) {
        words.push(CLASSIC_WORDS[i]!);
      } else {
        const index = (i + offset) % CLASSIC_WORDS.length;
        words.push(CLASSIC_WORDS[index]!);
      }
    }

    if (words.length > 0) {
      const first = words[0]!;
      words[0] = first.charAt(0).toUpperCase() + first.slice(1);
    }

    outputText = `${words.join(' ')}.`;
    sentenceCount = 1;
    paragraphCount = 1;
  } else if (options.unit === 'sentences') {
    const sentences = buildSentenceList(
      options.quantity,
      options.startWithClassicIntro,
      offset,
    );

    outputText = sentences.join(' ');
    sentenceCount = sentences.length;
    paragraphCount = 1;
  } else {
    const paragraphs: string[] = [];
    let totalSentences = 0;
    const sentencesPerParagraph = 4;

    for (let p = 0; p < options.quantity; p += 1) {
      const isFirstParagraph = p === 0 && options.startWithClassicIntro;

      const paragraphSentences = buildSentenceList(
        sentencesPerParagraph,
        isFirstParagraph,
        offset + p * sentencesPerParagraph,
      );

      totalSentences += paragraphSentences.length;
      paragraphs.push(paragraphSentences.join(' '));
    }

    outputText = paragraphs.join('\n\n');
    paragraphCount = paragraphs.length;
    sentenceCount = totalSentences;
  }

  return {
    ok: true,
    data: {
      outputText,
      wordCount: countWords(outputText),
      sentenceCount,
      paragraphCount,
    },
  };
}
