
// Tool 3: Pure HTML Entity Escape / Unescape (No DOM/innerHTML Execution)

export type HtmlEscapeMode = 'escape' | 'unescape';

export interface HtmlTransformResult {
  outputText: string;
  replacementCount: number;
  unrecognizedEntityCount: number;
}

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const NAMED_ENTITY_MAP: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  copy: '©',
  reg: '®',
  trade: '™',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  bull: '•',
  middot: '·',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
};

const ENTITY_TOKEN_REGEX =
  /&(?:#x([0-9a-fA-F]+)|#([0-9]+)|([A-Za-z][A-Za-z0-9]+));/g;

function isValidUnicodeScalar(codePoint: number): boolean {
  if (
    !Number.isInteger(codePoint) ||
    codePoint <= 0 ||
    codePoint > 0x10ffff
  ) {
    return false;
  }

  return !(codePoint >= 0xd800 && codePoint <= 0xdfff);
}

function decodeNumericEntity(digits: string, radix: number): string | null {
  const codePoint = Number.parseInt(digits, radix);

  if (!isValidUnicodeScalar(codePoint)) return null;

  return String.fromCodePoint(codePoint);
}

export function escapeHtmlText(rawText: string): HtmlTransformResult {
  if (rawText === '') {
    return { outputText: '', replacementCount: 0, unrecognizedEntityCount: 0 };
  }

  let replacementCount = 0;

  const outputText = rawText.replace(/[&<>"']/g, (character) => {
    replacementCount += 1;
    return ESCAPE_MAP[character] ?? character;
  });

  return {
    outputText,
    replacementCount,
    unrecognizedEntityCount: 0,
  };
}

export function unescapeHtmlText(rawText: string): HtmlTransformResult {
  if (rawText === '') {
    return { outputText: '', replacementCount: 0, unrecognizedEntityCount: 0 };
  }

  let replacementCount = 0;
  let unrecognizedEntityCount = 0;

  const outputText = rawText.replace(
    ENTITY_TOKEN_REGEX,
    (fullMatch, hexDigits?: string, decDigits?: string, named?: string) => {
      let decoded: string | null = null;

      if (hexDigits !== undefined) {
        decoded = decodeNumericEntity(hexDigits, 16);
      } else if (decDigits !== undefined) {
        decoded = decodeNumericEntity(decDigits, 10);
      } else if (named !== undefined) {
        // HTML named entity names are case-sensitive.
        // Own-property check prevents inherited object properties from resolving.
        if (Object.hasOwn(NAMED_ENTITY_MAP, named)) {
          decoded = NAMED_ENTITY_MAP[named] ?? null;
        }
      }

      if (decoded === null) {
        unrecognizedEntityCount += 1;
        return fullMatch;
      }

      replacementCount += 1;
      return decoded;
    },
  );

  return {
    outputText,
    replacementCount,
    unrecognizedEntityCount,
  };
}

export function transformHtmlEntities(
  rawText: string,
  mode: HtmlEscapeMode,
): HtmlTransformResult {
  return mode === 'escape'
    ? escapeHtmlText(rawText)
    : unescapeHtmlText(rawText);
}
