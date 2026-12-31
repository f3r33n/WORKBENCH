import { describe, expect, it } from 'vitest';
import { validateJsonSyntax } from '../../../src/core/json/validator';

describe('validateJsonSyntax', () => {
  it('validates a basic JSON object', () => {
    const result = validateJsonSyntax('{"name":"Fereen","age":22}');

    expect(result.status).toBe('valid');
    expect(result.message).toContain('Valid JSON');
    expect(result.stats?.rootType).toBe('object');
    expect(result.formattedPreview).toContain('"name": "Fereen"');
    expect(result.previewNotice).toBeUndefined();
  });

  it('validates nested objects and arrays', () => {
    const result = validateJsonSyntax(
      '{"user":{"name":"Ada","skills":["Python","Biology"]}}',
    );

    expect(result.status).toBe('valid');
    expect(result.stats?.rootType).toBe('object');
    expect(result.formattedPreview).toContain('"skills"');
    expect(result.formattedPreview).toContain('"Biology"');
  });

  it('recognizes an array as the root type', () => {
    const result = validateJsonSyntax('[1,2,3]');

    expect(result.status).toBe('valid');
    expect(result.stats?.rootType).toBe('array');
  });

  it('recognizes primitive JSON root values', () => {
    const cases = [
      ['"hello"', 'string'],
      ['42', 'number'],
      ['true', 'boolean'],
      ['null', 'null'],
    ] as const;

    for (const [input, expectedType] of cases) {
      const result = validateJsonSyntax(input);

      expect(result.status).toBe('valid');
      expect(result.stats?.rootType).toBe(expectedType);
    }
  });

  it('returns empty status for empty input', () => {
    const result = validateJsonSyntax('');

    expect(result.status).toBe('empty');
    expect(result.message).toContain('Provide JSON');
    expect(result.errorInfo).toBeUndefined();
  });

  it('returns empty status for whitespace-only input', () => {
    const result = validateJsonSyntax('   \n\t  ');

    expect(result.status).toBe('empty');
  });

  it('reports invalid JSON syntax', () => {
    const result = validateJsonSyntax('{"name":}');

    expect(result.status).toBe('invalid');
    expect(result.message.length).toBeGreaterThan(0);
    expect(result.errorInfo).toBeDefined();
    expect(result.formattedPreview).toBeUndefined();
  });

  it('detects trailing commas and provides a hint', () => {
    const result = validateJsonSyntax('{"name":"Ada",}');

    expect(result.status).toBe('invalid');
    expect(result.errorInfo?.hints.some(
      (hint) => hint.toLowerCase().includes('trailing comma'),
    )).toBe(true);
  });

  it('calculates UTF-8 byte size correctly', () => {
    const input = '{"text":"é"}';
    const result = validateJsonSyntax(input);

    expect(result.status).toBe('valid');
    expect(result.stats?.byteSize).toBe(
      new TextEncoder().encode(input).length,
    );
  });

  it('counts formatted preview lines for small valid JSON', () => {
    const result = validateJsonSyntax('{"user":{"name":"Ada"}}');

    expect(result.status).toBe('valid');
    expect(result.formattedPreview).toBeDefined();

    const expectedLines = result.formattedPreview!.split('\n').length;
    expect(result.stats?.lineCount).toBe(expectedLines);
  });

  it('accepts a UTF-8 BOM at the start of JSON input', () => {
    const result = validateJsonSyntax('\uFEFF{"name":"Ada"}');

    expect(result.status).toBe('valid');
    expect(result.stats?.rootType).toBe('object');
  });

  it('omits formatted preview for large valid input', () => {
    const largeValue = 'a'.repeat(128 * 1024 + 1);
    const input = JSON.stringify({ value: largeValue });

    const result = validateJsonSyntax(input);

    expect(result.status).toBe('valid');
    expect(result.formattedPreview).toBeUndefined();
    expect(result.previewNotice).toContain('input is large');
    expect(result.stats?.byteSize).toBe(
      new TextEncoder().encode(input).length,
    );
    expect(result.stats?.lineCount).toBe(input.split('\n').length);
  });

  it('does not count carriage returns as additional lines', () => {
    const input = '{\r\n"name": "Ada"\r\n}';
    const result = validateJsonSyntax(input);

    expect(result.status).toBe('valid');
    expect(result.stats?.lineCount).toBe(
      result.formattedPreview!.split('\n').length,
    );
  });
});
