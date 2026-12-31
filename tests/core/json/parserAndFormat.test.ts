import { describe, expect, it } from 'vitest';
import {
  formatJsonText,
  minifyJsonText,
  parseJsonStrict,
  validateJsonSyntax,
} from '../../../src/core/json';

describe('JSON parser, validator, formatter, and minifier', () => {
  it('parses valid nested objects, arrays, escaped quotes, unicode, null, and booleans', () => {
    const raw =
      '\uFEFF{"user":{"name":"Ada \\"Lovelace\\"","emoji":"🚀","active":true,"note":null},"scores":[1,2,3]}';
    const parsed = parseJsonStrict(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.value).toEqual({
      user: {
        name: 'Ada "Lovelace"',
        emoji: '🚀',
        active: true,
        note: null,
      },
      scores: [1, 2, 3],
    });
  });

  it('distinguishes empty input from invalid JSON and provides helpful hints without mutating input', () => {
    const empty = validateJsonSyntax('   \n  ');
    expect(empty.status).toBe('empty');

    const trailingComma = '{"a": 1, "b": 2,}';
    const invalidTrailing = validateJsonSyntax(trailingComma);
    expect(invalidTrailing.status).toBe('invalid');
    expect(invalidTrailing.errorInfo?.hints.some((h) => h.includes('Trailing comma'))).toBe(true);

    const unquotedKey = '{name: "Ada"}';
    const invalidUnquoted = validateJsonSyntax(unquotedKey);
    expect(invalidUnquoted.status).toBe('invalid');
    expect(invalidUnquoted.errorInfo?.hints.some((h) => h.includes('unquoted object key'))).toBe(
      true,
    );

    const mismatched = '{"items": [1, 2}';
    const invalidBrackets = validateJsonSyntax(mismatched);
    expect(invalidBrackets.status).toBe('invalid');
    expect(invalidBrackets.errorInfo?.hints.some((h) => h.includes('Mismatched'))).toBe(true);

    const valid = validateJsonSyntax('{"ok": true}');
    expect(valid.status).toBe('valid');
    expect(valid.stats?.rootType).toBe('object');
  });

  it('formats JSON with 2 spaces, 4 spaces, or tabs without modifying values', () => {
    const raw = '{"a":"  keep  spaces  ","b":[1,false,null]}';

    const two = formatJsonText(raw, '2-spaces');
    const four = formatJsonText(raw, '4-spaces');
    const tab = formatJsonText(raw, 'tab');

    expect(two.ok && two.data.formattedText).toContain('\n  "a": "  keep  spaces  "');
    expect(four.ok && four.data.formattedText).toContain('\n    "a": "  keep  spaces  "');
    expect(tab.ok && tab.data.formattedText).toContain('\n\t"a": "  keep  spaces  "');
    expect(two.ok && JSON.parse(two.data.formattedText)).toEqual(JSON.parse(raw));
  });

  it('minifies JSON while preserving meaningful whitespace inside string values and reporting byte reduction', () => {
    const pretty = JSON.stringify(
      {
        greeting: '  hello   world \n line2 ',
        flags: [true, false, null],
        count: 42,
      },
      null,
      4,
    );

    const res = minifyJsonText(pretty);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.minifiedText).toBe(
      '{"greeting":"  hello   world \\n line2 ","flags":[true,false,null],"count":42}',
    );
    expect(res.data.minifiedBytes).toBeLessThan(res.data.originalBytes);
    expect(res.data.reductionPercent).toBeGreaterThan(0);
    expect(JSON.parse(res.data.minifiedText)).toEqual(JSON.parse(pretty));
  });
});
