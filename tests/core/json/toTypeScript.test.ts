import { describe, expect, it } from 'vitest';
import { generateTypeScriptFromJson } from '../../../src/core/json/toTypeScript';

type GenerationResult = ReturnType<typeof generateTypeScriptFromJson>;

function getData(result: GenerationResult) {
  if (!result.ok) {
    throw new Error(result.error);
  }

  return result.data;
}

function expectFailure(result: GenerationResult) {
  expect(result.ok).toBe(false);

  if (result.ok) {
    throw new Error('Expected TypeScript generation to fail.');
  }

  expect(result.error.length).toBeGreaterThan(0);
}

describe('generateTypeScriptFromJson', () => {
  it('generates an interface from a basic JSON object', () => {
    const result = getData(
      generateTypeScriptFromJson(
        '{"name":"Fereen","age":22,"active":true}',
      ),
    );

    expect(result.code).toContain('name');
    expect(result.code).toContain('age');
    expect(result.code).toContain('active');
    expect(result.interfaceCount).toBeGreaterThan(0);
  });

  it('handles nested objects', () => {
    const result = getData(
      generateTypeScriptFromJson(
        JSON.stringify({
          user: {
            name: 'Fereen',
            address: {
              city: 'Srinagar',
            },
          },
        }),
      ),
    );

    expect(result.code).toContain('user');
    expect(result.code).toContain('address');
    expect(result.code).toContain('city');
  });

  it('handles arrays of objects', () => {
    const result = getData(
      generateTypeScriptFromJson(
        JSON.stringify({
          users: [
            { id: 1, name: 'A' },
            { id: 2, name: 'B' },
          ],
        }),
      ),
    );

    expect(result.code).toContain('users');
    expect(result.code).toContain('id');
    expect(result.code).toContain('name');
  });

  it('handles arrays containing mixed primitive values', () => {
    const result = getData(
      generateTypeScriptFromJson(
        '{"values":[1,"hello",true]}',
      ),
    );

    expect(result.code).toContain('values');
    expect(result.code.length).toBeGreaterThan(0);
  });

  it('handles empty objects and arrays', () => {
    const result = getData(
      generateTypeScriptFromJson(
        '{"items":[],"metadata":{}}',
      ),
    );

    expect(result.code).toContain('items');
    expect(result.code).toContain('metadata');
  });

  it('marks properties as optional when missing from some array objects', () => {
    const result = getData(
      generateTypeScriptFromJson(
        JSON.stringify({
          users: [
            { id: 1, name: 'A' },
            { id: 2 },
          ],
        }),
      ),
    );

    expect(result.code).toContain('id');
    expect(result.code).toMatch(/name\??\s*:/);
    expect(result.code).toMatch(/name\?/);
  });

  it('samples large arrays and reports the sampling disclaimer', () => {
    const values = Array.from(
      { length: 100 },
      (_, index) => ({ id: index }),
    );

    values.push({
      id: 100,
    });

    const result = getData(
      generateTypeScriptFromJson(
        JSON.stringify({ items: values }),
      ),
    );

    expect(result.code).toContain('items');
    expect(result.code).toContain('id');
    expect(result.code).not.toContain('hiddenFromSample');
    expect(result.disclaimer).toContain('sampled');
  });

  it('returns an error for invalid JSON', () => {
    const result = generateTypeScriptFromJson(
      '{"name": "Fereen",}',
    );

    expectFailure(result);
  });

  it('returns an error when an object exceeds the property limit', () => {
    const largeObject = Object.fromEntries(
      Array.from({ length: 5001 }, (_, index) => [
        `property${index}`,
        index,
      ]),
    );

    const result = generateTypeScriptFromJson(
      JSON.stringify(largeObject),
    );

    expectFailure(result);
  });

  it('returns an error for excessively long property names', () => {
    const longKey = 'a'.repeat(257);

    const result = generateTypeScriptFromJson(
      JSON.stringify({ [longKey]: 'value' }),
    );

    expectFailure(result);
  });

  it('generates non-empty code for valid JSON', () => {
    const result = getData(
      generateTypeScriptFromJson('{"status":"ok"}'),
    );

    expect(result.code.trim().length).toBeGreaterThan(0);
  });

  it('uses the supplied root interface name', () => {
    const result = getData(
      generateTypeScriptFromJson(
        '{"name":"Fereen"}',
        { rootName: 'UserPayload' },
      ),
    );

    expect(result.code).toContain('UserPayload');
  });
});
