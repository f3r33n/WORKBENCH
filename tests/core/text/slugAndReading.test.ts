import { describe, expect, it } from 'vitest';
import {
  calculateDetailedReadingTimeFromStats,
  countReadingText,
} from '../../../src/core/text/slugAndReading';
import {
  calculateDetailedReadingTime,
  generateUrlSlug,
} from '../../../src/core/text';

describe('Text to Slug Generator', () => {
  it('normalizes punctuation, diacritics, and whitespace into clean slugs', () => {
    const lower = generateUrlSlug("  Hello, World! Café Crème & 100% Ready — 2026  ", {
      casing: 'lower',
    });
    expect(lower.slug).toBe('hello-world-cafe-creme-100-ready-2026');
    expect(lower.segmentCount).toBe(7);

    const upper = generateUrlSlug('WORKBENCH Sidebar Extension', { casing: 'upper' });
    expect(upper.slug).toBe('WORKBENCH-SIDEBAR-EXTENSION');

    const empty = generateUrlSlug('   ---!!!   ');
    expect(empty.slug).toBe('');
    expect(empty.segmentCount).toBe(0);
  });
});

describe('Reading Time Calculator', () => {
  it('counts words and characters and computes adjustable reading time in minutes and seconds', () => {
    const words300 = Array.from({ length: 300 }, () => 'word').join(' ');

    const at200 = calculateDetailedReadingTime(words300, 200);
    expect(at200.wordCount).toBe(300);
    expect(at200.minutes).toBe(1);
    expect(at200.seconds).toBe(30);
    expect(at200.formattedTime).toBe('1 min 30 sec');

    const at300 = calculateDetailedReadingTime(words300, 300);
    expect(at300.minutes).toBe(1);
    expect(at300.seconds).toBe(0);
    expect(at300.formattedTime).toBe('1 min');

    const empty = calculateDetailedReadingTime('   ', 200);
    expect(empty.wordCount).toBe(0);
    expect(empty.formattedTime).toBe('0 min 0 sec');
  });
});
it('counts Unicode words, characters and paragraphs correctly', () => {
  const stats = countReadingText(
    "Hello world!\nThis is a second paragraph.\n\nCafé and don't stop.",
  );

  expect(stats.wordCount).toBe(11);
  expect(stats.paragraphCount).toBe(2);
  expect(stats.charactersWithSpaces).toBeGreaterThan(0);
  expect(stats.charactersWithoutSpaces).toBeLessThan(
    stats.charactersWithSpaces,
  );
});

it('calculates different reading speeds without recounting text', () => {
  const stats = countReadingText(
    Array.from({ length: 600 }, () => 'word').join(' '),
  );

  const slow = calculateDetailedReadingTimeFromStats(stats, 150);
  const average = calculateDetailedReadingTimeFromStats(stats, 200);
  const fast = calculateDetailedReadingTimeFromStats(stats, 300);

  expect(slow.formattedTime).toBe('4 min');
  expect(average.formattedTime).toBe('3 min');
  expect(fast.formattedTime).toBe('2 min');

  expect(stats.wordCount).toBe(600);
});

it('handles whitespace-only and empty documents', () => {
  const empty = countReadingText('');
  const whitespace = countReadingText(' \n\t\r\n ');

  expect(empty.wordCount).toBe(0);
  expect(empty.paragraphCount).toBe(0);
  expect(whitespace.wordCount).toBe(0);
  expect(whitespace.paragraphCount).toBe(0);

  expect(
    calculateDetailedReadingTimeFromStats(whitespace, 200).totalSeconds,
  ).toBe(0);
});

it('clamps invalid and out-of-range reading speeds', () => {
  const stats = countReadingText('one two three');

  expect(
    calculateDetailedReadingTimeFromStats(stats, 10).wordsPerMinute,
  ).toBe(50);

  expect(
    calculateDetailedReadingTimeFromStats(stats, 2000).wordsPerMinute,
  ).toBe(1000);

  expect(
    calculateDetailedReadingTimeFromStats(stats, Number.NaN).wordsPerMinute,
  ).toBe(200);
});