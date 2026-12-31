import { describe, expect, it } from 'vitest';
import {
  convertNumberToWords,
  numberToRomanNumeral,
  type WordsCaseStyle,
  romanNumeralToNumber,
} from '../../../src/core/converters';

describe('Number to Words Converter', () => {
  it('converts zero, negative, decimal, and large integers into consistent English words', () => {
    const zero = convertNumberToWords('0');
    expect(zero.ok && zero.data.words).toBe('Zero');

    const neg = convertNumberToWords('-42', 'lower');
    expect(neg.ok && neg.data.words).toBe('negative forty-two');

    const dec = convertNumberToWords('45.09', 'lower');
    expect(dec.ok && dec.data.words).toBe('forty-five point zero nine');

    const large = convertNumberToWords('1,234,567,890,012', 'lower');
    expect(large.ok).toBe(true);
    if (large.ok) {
      expect(large.data.words).toBe(
        'one trillion two hundred thirty-four billion five hundred sixty-seven million eight hundred ninety thousand twelve',
      );
    }

    expect(convertNumberToWords('').ok).toBe(false);
    expect(convertNumberToWords('12.34.56').ok).toBe(false);
    expect(convertNumberToWords('abc').ok).toBe(false);
  });
  it('accepts correctly grouped and ungrouped numbers', () => {
    const grouped = convertNumberToWords('1,234,567', 'lower');
    const ungrouped = convertNumberToWords('1234567', 'lower');

    expect(grouped.ok && grouped.data.words).toBe(
      'one million two hundred thirty-four thousand five hundred sixty-seven',
    );

    expect(ungrouped).toEqual(grouped);
  });

  it.each([
    '1,,234',
    '12,34',
    '1234,567',
    ',123',
    '123,',
    '1,23,456',
    '1.2.3',
    '--123',
    '+-123',
    '.45',
    '45.',
    '1e5',
  ])('rejects malformed numeric input: %s', (input) => {
    expect(convertNumberToWords(input).ok).toBe(false);
  });

  it('preserves decimal digits including trailing zeros', () => {
    const result = convertNumberToWords('12.0500', 'lower');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.words).toBe(
        'twelve point zero five zero zero',
      );
      expect(result.data.normalizedInput).toBe('12.0500');
    }
  });

  it('handles leading zeros and positive signs', () => {
    const result = convertNumberToWords('+00042', 'lower');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.words).toBe('forty-two');
      expect(result.data.normalizedInput).toBe('42');
    }
  });

  it('does not describe negative zero as negative', () => {
    const integer = convertNumberToWords('-000');
    const decimal = convertNumberToWords('-0.000');

    expect(integer.ok && integer.data.words).toBe('Zero');
    expect(decimal.ok && decimal.data.words).toBe(
      'Zero point zero zero zero',
    );
  });

  it('supports all capitalization styles', () => {
    const sentence = convertNumberToWords('123', 'sentence');
    const title = convertNumberToWords('123', 'title');
    const lower = convertNumberToWords('123', 'lower');

    expect(sentence.ok && sentence.data.words).toBe('One hundred twenty-three');
    expect(title.ok && title.data.words).toBe('One Hundred Twenty-Three');
    expect(lower.ok && lower.data.words).toBe('one hundred twenty-three');
  });

  it('rejects unsupported capitalization styles at runtime', () => {
    const result = convertNumberToWords(
      '123',
      'uppercase' as WordsCaseStyle,
    );

    expect(result.ok).toBe(false);
  });

  it('rejects non-string input at runtime', () => {
    const result = convertNumberToWords(123 as unknown as string);

    expect(result.ok).toBe(false);
  });

  it('rejects input exceeding the maximum input length', () => {
    const result = convertNumberToWords('1'.repeat(257));

    expect(result.ok).toBe(false);
  });

  it('rejects integer values beyond the supported scale', () => {
    const result = convertNumberToWords('1'.repeat(25));

    expect(result.ok).toBe(false);
  });

  it('supports the maximum 24-digit integer range', () => {
    const result = convertNumberToWords('999999999999999999999999', 'lower');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.words).toContain('sextillion');
    }
  });
});

describe('Roman Numeral Converter', () => {
  it('converts standard integers 1..3999 and round-trips canonical Roman numerals', () => {
    expect(numberToRomanNumeral(1)).toEqual({ ok: true, data: 'I' });
    expect(numberToRomanNumeral(1994)).toEqual({ ok: true, data: 'MCMXCIV' });
    expect(numberToRomanNumeral(3999)).toEqual({ ok: true, data: 'MMMCMXCIX' });

    const back = romanNumeralToNumber('  mcmxciv ');
    expect(back.ok).toBe(true);
    if (back.ok) {
      expect(back.data.value).toBe(1994);
      expect(back.data.normalizedRoman).toBe('MCMXCIV');
    }
  });

  it('rejects out-of-range integers and invalid Roman numeral combinations with explanations', () => {
    expect(numberToRomanNumeral(0).ok).toBe(false);
    expect(numberToRomanNumeral(-5).ok).toBe(false);
    expect(numberToRomanNumeral(4000).ok).toBe(false);
    expect(numberToRomanNumeral('12.5').ok).toBe(false);

    expect(romanNumeralToNumber('').ok).toBe(false);
    expect(romanNumeralToNumber('IIII').ok).toBe(false);
    expect(romanNumeralToNumber('VV').ok).toBe(false);
    expect(romanNumeralToNumber('IC').ok).toBe(false);
    expect(romanNumeralToNumber('IIV').ok).toBe(false);
    expect(romanNumeralToNumber('VX').ok).toBe(false);
    expect(romanNumeralToNumber('ABC').ok).toBe(false);
  });

  it('handles lowercase and surrounding whitespace', () => {
    expect(romanNumeralToNumber('  mmxxvi  ')).toEqual({
      ok: true,
      data: {
        value: 2026,
        normalizedRoman: 'MMXXVI',
      },
    });
  });

  it('handles minimum and maximum supported values', () => {
    expect(numberToRomanNumeral(1)).toEqual({
      ok: true,
      data: 'I',
    });

    expect(numberToRomanNumeral(3999)).toEqual({
      ok: true,
      data: 'MMMCMXCIX',
    });

    expect(romanNumeralToNumber('I').ok).toBe(true);
    expect(romanNumeralToNumber('MMMCMXCIX').ok).toBe(true);
  });

  it.each([
    'IIII',
    'VV',
    'LL',
    'DD',
    'IC',
    'IL',
    'XM',
    'VX',
    'IIV',
    'XXL',
    'MCMC',
    'MMMM',
  ])('rejects noncanonical Roman numeral: %s', (input) => {
    expect(romanNumeralToNumber(input).ok).toBe(false);
  });

  it('rejects input exceeding the maximum Roman numeral length', () => {
    expect(romanNumeralToNumber('M'.repeat(16)).ok).toBe(false);
  });

  it('rejects excessively long input before conversion', () => {
    expect(romanNumeralToNumber(' '.repeat(257)).ok).toBe(false);
    expect(numberToRomanNumeral('1'.repeat(257)).ok).toBe(false);
  });

  it('rejects invalid runtime input types', () => {
    expect(
      romanNumeralToNumber(123 as unknown as string).ok,
    ).toBe(false);

    expect(
      numberToRomanNumeral(null as unknown as number).ok,
    ).toBe(false);
  });

  it('rejects non-integer and non-finite numeric values', () => {
    expect(numberToRomanNumeral(12.5).ok).toBe(false);
    expect(numberToRomanNumeral(Number.NaN).ok).toBe(false);
    expect(numberToRomanNumeral(Number.POSITIVE_INFINITY).ok).toBe(false);
  });

  it('accepts valid numeric strings with leading zeros and signs', () => {
    expect(numberToRomanNumeral('+001994')).toEqual({
      ok: true,
      data: 'MCMXCIV',
    });
  });

});
