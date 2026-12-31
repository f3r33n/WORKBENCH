
import { describe, expect, it } from 'vitest';
import {
  JSONPATH_MAX_RESULTS,
  queryJsonPath,
} from '../../../src/core/json';

const sampleJson = JSON.stringify({
  users: [
    { name: 'Ada', age: 36 },
    { name: 'Grace', age: 40 },
  ],
  profile: { name: 'Fereen' },
});

describe('queryJsonPath', () => {
  it('selects properties using dot notation', () => {
    const result = queryJsonPath(sampleJson, '$.users[*].name');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual(['Ada', 'Grace']);
      expect(result.data.matchCount).toBe(2);
      expect(result.data.truncated).toBe(false);
    }
  });

  it('supports recursive descent', () => {
    const result = queryJsonPath(sampleJson, '$..age');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual([36, 40]);
    }
  });

  it('supports array indexes', () => {
    const result = queryJsonPath(sampleJson, '$.users[0].name');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual(['Ada']);
    }
  });

  it('supports array slices', () => {
    const result = queryJsonPath(sampleJson, '$.users[0:2].name');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual(['Ada', 'Grace']);
    }
  });

  it('supports quoted property names', () => {
    const result = queryJsonPath(sampleJson, '$["profile"].name');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual(['Fereen']);
    }
  });

  it('supports array unions', () => {
    const result = queryJsonPath(sampleJson, '$.users[0,1].name');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual(['Ada', 'Grace']);
    }
  });

  it('returns an empty match list for valid paths with no matches', () => {
    const result = queryJsonPath(sampleJson, '$.missing');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toEqual([]);
      expect(result.data.matchCount).toBe(0);
      expect(result.data.truncated).toBe(false);
    }
  });

  it('rejects empty expressions', () => {
    const result = queryJsonPath(sampleJson, '   ');

    expect(result.ok).toBe(false);
  });

  it('rejects expressions that do not start with root symbol', () => {
    const result = queryJsonPath(sampleJson, 'users[*].name');

    expect(result.ok).toBe(false);
  });

  it('rejects expressions longer than 500 characters', () => {
    const result = queryJsonPath(sampleJson, '$.' + 'a'.repeat(500));

    expect(result.ok).toBe(false);
  });

  it('rejects unclosed brackets', () => {
    const result = queryJsonPath(sampleJson, '$.users[');

    expect(result.ok).toBe(false);
  });

  it('rejects unexpected closing brackets', () => {
    const result = queryJsonPath(sampleJson, '$.users]');

    expect(result.ok).toBe(false);
  });

  it('rejects unclosed quotes', () => {
    const result = queryJsonPath(sampleJson, '$["profile]');

    expect(result.ok).toBe(false);
  });

  it('rejects incomplete recursive descent', () => {
    const result = queryJsonPath(sampleJson, '$..');

    expect(result.ok).toBe(false);
  });

  it('rejects filter expressions because evaluation is disabled', () => {
    const result = queryJsonPath(
      sampleJson,
      '$.users[?(@.age > 35)].name',
    );

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('disabled');
    }
  });

  it('rejects invalid JSON input', () => {
    const result = queryJsonPath('{"users": [}', '$.users');

    expect(result.ok).toBe(false);
  });

  it('rejects empty JSON input', () => {
    const result = queryJsonPath('', '$');

    expect(result.ok).toBe(false);
  });

  it('limits returned matches', () => {
    const users = Array.from(
      { length: JSONPATH_MAX_RESULTS + 5 },
      (_, index) => ({ id: index }),
    );

    const result = queryJsonPath(
      JSON.stringify({ users }),
      '$.users[*]',
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.matches).toHaveLength(JSONPATH_MAX_RESULTS);
      expect(result.data.matchCount).toBe(JSONPATH_MAX_RESULTS + 5);
      expect(result.data.truncated).toBe(true);
    }
  });
});
