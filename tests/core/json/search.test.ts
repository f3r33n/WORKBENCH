
import { describe, expect, it } from 'vitest';
import { searchJsonText } from '../../../src/core/json/search';

const ALL_SCOPES = {
  keys: true,
  strings: true,
  numbers: true,
  booleans: true,
};

describe('JSON Search', () => {
  it('finds matching keys and primitive values', () => {
    const result = searchJsonText(
      '{"name":"Alice","age":22,"active":true}',
      {
        query: 'Alice',
        scopes: ALL_SCOPES,
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.totalMatches).toBe(1);
      expect(result.data.matches[0]?.target).toBe('string');
      expect(result.data.matches[0]?.path).toBe('name');
    }
  });

  it('finds matching object keys', () => {
    const result = searchJsonText(
      '{"username":"Alice","other":"Bob"}',
      {
        query: 'user',
        scopes: ALL_SCOPES,
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches[0]?.target).toBe('key');
      expect(result.data.matches[0]?.path).toBe('username');
    }
  });

  it('preserves nested JSON paths', () => {
    const result = searchJsonText(
      '{"user":{"name":"Alice"}}',
      {
        query: 'Alice',
        scopes: ALL_SCOPES,
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches[0]?.path).toBe('user.name');
    }
  });

  it('searches numbers and booleans', () => {
    const result = searchJsonText(
      '{"age":22,"active":true}',
      {
        query: '2',
        scopes: {
          keys: false,
          strings: false,
          numbers: true,
          booleans: false,
        },
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.totalMatches).toBe(1);
      expect(result.data.matches[0]?.target).toBe('number');
    }
  });

  it('supports case-insensitive searching by default', () => {
    const result = searchJsonText('{"name":"ALICE"}', {
      query: 'alice',
      scopes: ALL_SCOPES,
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.totalMatches).toBe(1);
    }
  });

  it('supports case-sensitive searching', () => {
    const result = searchJsonText('{"name":"ALICE"}', {
      query: 'alice',
      caseSensitive: true,
      scopes: ALL_SCOPES,
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.totalMatches).toBe(0);
    }
  });

  it('limits stored results and reports truncation', () => {
    const result = searchJsonText(
      '["apple","apple","apple","apple"]',
      {
        query: 'apple',
        maxResults: 2,
        scopes: ALL_SCOPES,
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toHaveLength(2);
      expect(result.data.totalMatches).toBe(4);
      expect(result.data.truncated).toBe(true);
      expect(result.data.scanLimited).toBe(false);
    }
  });

  it('does not serialize an entire matching object', () => {
    const result = searchJsonText(
      '{"matchingObject":{"large":"data","nested":{"value":123}}}',
      {
        query: 'matching',
        scopes: ALL_SCOPES,
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      const match = result.data.matches[0];

      expect(match?.target).toBe('key');
      expect(match?.valuePreview).toBe('Object');
      expect(match?.valueTruncated).toBe(true);
      expect(match?.rawValueText).not.toContain('"nested"');
    }
  });

  it('limits oversized string values', () => {
    const largeValue = 'a'.repeat(15_000);

    const result = searchJsonText(
      JSON.stringify({ description: largeValue }),
      {
        query: 'aaaa',
        scopes: {
          keys: false,
          strings: true,
          numbers: false,
          booleans: false,
        },
      },
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      const match = result.data.matches[0];

      expect(match?.valueTruncated).toBe(true);
      expect(match?.rawValueText.length).toBeLessThan(10_100);
    }
  });

  it('rejects an empty search query', () => {
    const result = searchJsonText('{"name":"Alice"}', {
      query: '  ',
      scopes: ALL_SCOPES,
    });

    expect(result.ok).toBe(false);
  });

  it('rejects when no search scope is enabled', () => {
    const result = searchJsonText('{"name":"Alice"}', {
      query: 'Alice',
      scopes: {
        keys: false,
        strings: false,
        numbers: false,
        booleans: false,
      },
    });

    expect(result.ok).toBe(false);
  });
});
