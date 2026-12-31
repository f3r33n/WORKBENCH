import { describe, expect, it } from 'vitest';
import {
  convertTextCase,
  deduplicateTextLines,
  sortTextLines,
  type TextCaseFormat,
} from '../../../src/core/text';

describe('Remove Duplicate Lines, Sort Lines, and Case Converter', () => {
  it('deduplicates lines keeping first or last while preserving original formatting of retained lines', () => {
    const input = '  Alpha  \nbeta\nALPHA\n\n\ngamma\n  alpha  ';

    const first = deduplicateTextLines(input, {
      keep: 'first',
      caseSensitive: false,
      trimForComparison: true,
      blankLines: 'preserve-all',
    });
    expect(first.removedDuplicateCount).toBe(2);
    expect(first.outputText).toBe('  Alpha  \nbeta\n\n\ngamma');

    const last = deduplicateTextLines(input, {
      keep: 'last',
      caseSensitive: false,
      trimForComparison: true,
      blankLines: 'remove-all',
    });
    expect(last.removedBlankCount).toBe(2);
    expect(last.removedDuplicateCount).toBe(2);
    expect(last.outputText).toBe('beta\ngamma\n  alpha  ');
  });

it('natural-sorts large numbers and leading-zero equivalents correctly', () => {
  const result = sortTextLines(
    'item100000000000000000000\nitem02\nitem2\nitem10\nitem1',
    {
      mode: 'natural',
      direction: 'asc',
    },
  );

  expect(result.outputText).toBe(
    'item1\nitem02\nitem2\nitem10\nitem100000000000000000000',
  );
});

it('preserves original order for equal natural-sort values', () => {
  const result = sortTextLines(
    'item2-first\nitem02-second\nitem2-third',
    {
      mode: 'natural',
      direction: 'asc',
    },
  );

  expect(result.outputText).toBe(
    'item2-first\nitem02-second\nitem2-third',
  );
});

it('preserves CRLF line endings', () => {
  const result = sortTextLines('z\r\na\r\nb', {
    mode: 'alphabetical',
    direction: 'asc',
  });

  expect(result.outputText).toBe('a\r\nb\r\nz');
});

  it('sorts lines alphabetically, in reverse, numerically, naturally, and stably', () => {
    const lines = 'item10\nitem2\nitem1\n\nitem2';

    const naturalAsc = sortTextLines(lines, {
      mode: 'natural',
      direction: 'asc',
      blankLines: 'exclude',
    });
    expect(naturalAsc.removedBlankCount).toBe(1);
    expect(naturalAsc.outputText).toBe('item1\nitem2\nitem2\nitem10');

    const alphaDesc = sortTextLines('Banana\napple\nCherry', {
      mode: 'alphabetical',
      direction: 'desc',
      caseSensitive: false,
    });
    expect(alphaDesc.outputText).toBe('Cherry\nBanana\napple');

    const numericAsc = sortTextLines('100\n20\n3\nnot-a-number', {
      mode: 'numeric',
      direction: 'asc',
    });
    expect(numericAsc.nonNumericCount).toBe(1);
    expect(numericAsc.outputText).toBe('3\n20\n100\nnot-a-number');

    const preserveBlanks = sortTextLines('z\n\na', {
      mode: 'alphabetical',
      direction: 'asc',
      blankLines: 'preserve-positions',
    });
    expect(preserveBlanks.outputText).toBe('a\n\nz');
  });

  it('converts all 9 case formats while preserving punctuation, lines, and Unicode letters', () => {
    const sample = 'hello   WORLD, café!';
    const expected: Record<TextCaseFormat, string> = {
      upper: 'HELLO   WORLD, CAFÉ!',
      lower: 'hello   world, café!',
      title: 'Hello   World, Café!',
      sentence: 'Hello   world, café!',
      camel: 'helloWorldCafé',
      pascal: 'HelloWorldCafé',
      snake: 'hello_world_café',
      kebab: 'hello-world-café',
      constant: 'HELLO_WORLD_CAFÉ',
    };

    (Object.keys(expected) as TextCaseFormat[]).forEach((fmt) => {
      expect(convertTextCase(sample, fmt)).toBe(expected[fmt]);
    });

    // Multi-line identifier conversion converts each line independently
    expect(convertTextCase('firstName\nLast Name', 'snake')).toBe('first_name\nlast_name');
    expect(convertTextCase('first sentence. second sentence!\nnew line.', 'sentence')).toBe(
      'First sentence. Second sentence!\nNew line.',
    );
  });
});
