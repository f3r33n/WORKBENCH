import { detectLineEnding } from './types';

// Tool 4: Case Converter (9 Prose & Identifier Formats)

export type TextCaseFormat =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant';

function splitWordsForIdentifier(line: string): string[] {
  // Insert boundaries between camelCase/PascalCase transitions, then extract Unicode letter/digit runs
  const withBoundaries = line
    .replace(/([\p{Ll}\p{N}])([\p{Lu}])/gu, '$1 $2')
    .replace(/([\p{Lu}]+)([\p{Lu}][\p{Ll}])/gu, '$1 $2');

  const matches = withBoundaries.match(/[\p{L}\p{N}]+/gu);
  return matches ?? [];
}

function capitalizeFirstLetter(word: string): string {
  const chars = Array.from(word);
  if (chars.length === 0) return '';
  return chars[0]!.toLocaleUpperCase() + chars.slice(1).join('').toLocaleLowerCase();
}

function toTitleCase(text: string): string {
  // Preserves spacing and punctuation around Unicode words
  return text.replace(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu, (word) =>
    capitalizeFirstLetter(word),
  );
}

function toSentenceCase(text: string): string {
  const lower = text.toLocaleLowerCase();
  // Capitalize the first letter at the start of text, after newline, or after . ! ?
  return lower.replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (_m, prefix: string, letter: string) => {
    return `${prefix}${letter.toLocaleUpperCase()}`;
  });
}

function convertLineToIdentifierCase(line: string, format: 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant'): string {
  if (line.trim() === '') {
    return line;
  }

  const words = splitWordsForIdentifier(line);
  if (words.length === 0) {
    return line;
  }

  switch (format) {
    case 'camel':
      return words
        .map((w, idx) =>
          idx === 0 ? w.toLocaleLowerCase() : capitalizeFirstLetter(w),
        )
        .join('');
    case 'pascal':
      return words.map((w) => capitalizeFirstLetter(w)).join('');
    case 'snake':
      return words.map((w) => w.toLocaleLowerCase()).join('_');
    case 'kebab':
      return words.map((w) => w.toLocaleLowerCase()).join('-');
    case 'constant':
      return words.map((w) => w.toLocaleUpperCase()).join('_');
  }
}

export function convertTextCase(rawText: string, format: TextCaseFormat): string {
  if (rawText === '') {
    return '';
  }

  switch (format) {
    case 'upper':
      return rawText.toLocaleUpperCase();
    case 'lower':
      return rawText.toLocaleLowerCase();
    case 'title':
      return toTitleCase(rawText);
    case 'sentence':
      return toSentenceCase(rawText);
    case 'camel':
    case 'pascal':
    case 'snake':
    case 'kebab':
    case 'constant': {
      const sep = detectLineEnding(rawText);
      return rawText
        .split(/\r\n|\n/)
        .map((line) => convertLineToIdentifierCase(line, format))
        .join(sep);
    }
  }
}
