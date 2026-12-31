
import type { OperationResult } from '../common/types';

// Number to English Words Converter
// Supports integers up to 24 significant digits and decimal values.

export type WordsCaseStyle = 'sentence' | 'lower' | 'title';

export interface NumberToWordsResult {
  words: string;
  normalizedInput: string;
}

export const NUMBER_TO_WORDS_MAX_INPUT_LENGTH = 256;

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six',
  'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen',
] as const;

const TENS = [
  '', '', 'twenty', 'thirty', 'forty',
  'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
] as const;

const SCALES = [
  '',
  'thousand',
  'million',
  'billion',
  'trillion',
  'quadrillion',
  'quintillion',
  'sextillion',
] as const;

const VALID_CASE_STYLES = new Set<WordsCaseStyle>([
  'sentence',
  'lower',
  'title',
]);
function convertThreeDigits(num: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    const hundredsWord = ONES[hundreds];

    if (hundredsWord === undefined) {
      return '';
    }

    parts.push(`${hundredsWord} hundred`);
  }

  if (remainder > 0) {
    if (remainder < 20) {
      const remainderWord = ONES[remainder];

      if (remainderWord === undefined) {
        return '';
      }

      parts.push(remainderWord);
    } else {
      const tens = Math.floor(remainder / 10);
      const ones = remainder % 10;

      const tensWord = TENS[tens];

      if (tensWord === undefined) {
        return '';
      }

      if (ones > 0) {
        const onesWord = ONES[ones];

        if (onesWord === undefined) {
          return '';
        }

        parts.push(`${tensWord}-${onesWord}`);
      } else {
        parts.push(tensWord);
      }
    }
  }

  return parts.join(' ');
}

function integerDigitsToWords(
  digitsRaw: string,
): OperationResult<string> {
  const stripped = digitsRaw.replace(/^0+/, '') || '0';

  if (stripped === '0') {
    return { ok: true, data: 'zero' };
  }

  const maxDigits = SCALES.length * 3;

  if (stripped.length > maxDigits) {
    return {
      ok: false,
      error: `Integer part exceeds the maximum supported length of ${maxDigits} digits.`,
    };
  }

  const chunks: number[] = [];

  for (let end = stripped.length; end > 0; end -= 3) {
    const start = Math.max(0, end - 3);
    chunks.push(Number(stripped.slice(start, end)));
  }

  const groupWords: string[] = [];

  for (let i = chunks.length - 1; i >= 0; i -= 1) {
    const chunk = chunks[i];

    if (chunk === undefined || chunk === 0) continue;

    const chunkText = convertThreeDigits(chunk);
    const scale = SCALES[i];

    groupWords.push(scale ? `${chunkText} ${scale}` : chunkText);
  }

  return {
    ok: true,
    data: groupWords.join(' '),
  };
}

function applyCaseStyle(
  text: string,
  style: WordsCaseStyle,
): string {
  if (style === 'lower' || !text) return text;

  if (style === 'sentence') {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  return text.replace(
    /(^|[\s-])([a-z])/g,
    (_, separator: string, letter: string) =>
      `${separator}${letter.toUpperCase()}`,
  );
}

export function convertNumberToWords(
  rawInput: string,
  caseStyle: WordsCaseStyle = 'sentence',
): OperationResult<NumberToWordsResult> {
  if (typeof rawInput !== 'string') {
    return {
      ok: false,
      error: 'Input must be a text value.',
    };
  }

  if (!VALID_CASE_STYLES.has(caseStyle)) {
    return {
      ok: false,
      error: 'Invalid output capitalization style.',
    };
  }

  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter a number (integer or decimal) to convert into English words.',
    };
  }

  if (trimmed.length > NUMBER_TO_WORDS_MAX_INPUT_LENGTH) {
    return {
      ok: false,
      error: `Input cannot exceed ${NUMBER_TO_WORDS_MAX_INPUT_LENGTH} characters.`,
    };
  }

  // Commas are accepted only in valid thousands-grouping positions.
  const match =
    /^([+-])?((?:\d+|\d{1,3}(?:,\d{3})+))(?:\.(\d+))?$/.exec(trimmed);

  if (!match) {
    return {
      ok: false,
      error:
        'Invalid number format. Use digits, correctly grouped commas, an optional leading sign, and an optional decimal point.',
    };
  }

  const sign = match[1];
  const integerPart = match[2]!.replace(/,/g, '');
  const decimalPart = match[3];

  const integerResult = integerDigitsToWords(integerPart);

  if (!integerResult.ok) {
    return integerResult;
  }

  const isZero =
    integerResult.data === 'zero' &&
    (!decimalPart || /^0+$/.test(decimalPart));

  const parts: string[] = [];

  if (sign === '-' && !isZero) {
    parts.push('negative');
  }

  parts.push(integerResult.data);

  if (decimalPart !== undefined) {
    const decimalWords = [...decimalPart].map(
      (digit) => ONES[Number(digit)]!,
    );

    parts.push('point', ...decimalWords);
  }

  const normalizedInteger =
    integerPart.replace(/^0+/, '') || '0';

  const normalizedInput =
    `${sign === '-' && !isZero ? '-' : ''}${normalizedInteger}` +
    (decimalPart !== undefined ? `.${decimalPart}` : '');

  return {
    ok: true,
    data: {
      words: applyCaseStyle(parts.join(' '), caseStyle),
      normalizedInput,
    },
  };
}
