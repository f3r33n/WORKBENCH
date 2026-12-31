import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { convertJsonYaml } from '../../../src/core/json';

describe('YAML / JSON converter', () => {
  describe('YAML to JSON', () => {
    it('converts nested YAML objects and arrays', () => {
      const raw = `
user:
  name: Ada
  active: true
  score: 42
  note: null
items:
  - first
  - second
`;

      const result = convertJsonYaml(raw, 'yaml-to-json');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual({
        user: {
          name: 'Ada',
          active: true,
          score: 42,
          note: null,
        },
        items: ['first', 'second'],
      });
      expect(result.data.sourceFormat).toBe('yaml');
      expect(result.data.targetFormat).toBe('json');
      expect(result.data.lineCount).toBeGreaterThan(1);
    });

    it('uses YAML 1.2 core scalar rules', () => {
      const result = convertJsonYaml(
        'enabled: true\nlegacyYes: yes\nlegacyNo: no\nonValue: on\noffValue: off',
        'yaml-to-json',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual({
        enabled: true,
        legacyYes: 'yes',
        legacyNo: 'no',
        onValue: 'on',
        offValue: 'off',
      });
    });

    it('supports scalar and null document roots', () => {
      const stringResult = convertJsonYaml('"hello"', 'yaml-to-json');
      const nullResult = convertJsonYaml('null', 'yaml-to-json');

      expect(stringResult.ok && stringResult.data.convertedText).toBe('"hello"');
      expect(nullResult.ok && nullResult.data.convertedText).toBe('null');
    });

    it('supports sequence document roots', () => {
      const result = convertJsonYaml('- first\n- second\n- third', 'yaml-to-json');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual([
        'first',
        'second',
        'third',
      ]);
    });

    it('preserves empty objects and arrays', () => {
      const result = convertJsonYaml(
        'emptyObject: {}\nemptyArray: []',
        'yaml-to-json',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual({
        emptyObject: {},
        emptyArray: [],
      });
    });

    it('preserves quoted strings that resemble YAML values', () => {
      const result = convertJsonYaml(
        'date: "2026-12-28"\nnumber: "42"\nboolean: "true"',
        'yaml-to-json',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual({
        date: '2026-12-28',
        number: '42',
        boolean: 'true',
      });
    });

    it('handles comments without including them in the JSON output', () => {
      const result = convertJsonYaml(
        '# User information\nname: Ada # display name\nactive: true',
        'yaml-to-json',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(JSON.parse(result.data.convertedText)).toEqual({
        name: 'Ada',
        active: true,
      });
    });

    it('rejects empty input', () => {
      const result = convertJsonYaml('  \n ', 'yaml-to-json');

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('Enter YAML');
    });

    it('rejects malformed YAML', () => {
      const result = convertJsonYaml('name: Ada\n  age: 21', 'yaml-to-json');

      expect(result.ok).toBe(false);
    });

    it('rejects duplicate mapping keys', () => {
      const result = convertJsonYaml('name: Ada\nname: Grace', 'yaml-to-json');

      expect(result.ok).toBe(false);
    });

    it('rejects non-string mapping keys', () => {
      const result = convertJsonYaml('1: numeric key', 'yaml-to-json');

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('non-string key');
    });

    it('rejects non-finite YAML numbers', () => {
      const result = convertJsonYaml('value: .nan', 'yaml-to-json');

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('finite number');
    });

    it('rejects multiple YAML documents', () => {
      const result = convertJsonYaml(
        '---\nname: Ada\n---\nname: Grace',
        'yaml-to-json',
      );

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('one YAML document');
    });

    it('rejects circular aliases', () => {
      const result = convertJsonYaml('item: &item [*item]', 'yaml-to-json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.toLowerCase()).toContain('circular');
      }
    });

    it('rejects unsupported custom tags', () => {
      const result = convertJsonYaml('value: !custom something', 'yaml-to-json');

      expect(result.ok).toBe(false);
    });
  });

  describe('JSON to YAML', () => {
    it('converts nested JSON and preserves its values', () => {
      const raw = JSON.stringify(
        {
          user: { name: 'Ada', active: true, score: 42 },
          items: ['first', 'second'],
          note: null,
        },
        null,
        2,
      );

      const result = convertJsonYaml(raw, 'json-to-yaml');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(YAML.parse(result.data.convertedText)).toEqual(JSON.parse(raw));
      expect(result.data.sourceFormat).toBe('json');
      expect(result.data.targetFormat).toBe('yaml');
    });

    it('supports scalar and null JSON roots', () => {
      const stringResult = convertJsonYaml('"hello"', 'json-to-yaml');
      const nullResult = convertJsonYaml('null', 'json-to-yaml');

      expect(stringResult.ok).toBe(true);
      expect(nullResult.ok).toBe(true);

      if (stringResult.ok) {
        expect(YAML.parse(stringResult.data.convertedText)).toBe('hello');
      }
      if (nullResult.ok) {
        expect(YAML.parse(nullResult.data.convertedText)).toBeNull();
      }
    });

    it('supports array roots', () => {
      const raw = '["one", 2, true, null]';
      const result = convertJsonYaml(raw, 'json-to-yaml');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(YAML.parse(result.data.convertedText)).toEqual(JSON.parse(raw));
    });

    it('preserves empty objects and arrays', () => {
      const raw = '{"emptyObject":{},"emptyArray":[]}';
      const result = convertJsonYaml(raw, 'json-to-yaml');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(YAML.parse(result.data.convertedText)).toEqual(JSON.parse(raw));
    });

    it('preserves Unicode and escaped string values', () => {
      const raw = JSON.stringify({
        greeting: 'Hello 🌍',
        text: 'First line\nSecond line',
        quote: 'She said "hello"',
        backslash: 'folder\\file',
      });

      const result = convertJsonYaml(raw, 'json-to-yaml');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(YAML.parse(result.data.convertedText)).toEqual(JSON.parse(raw));
    });

    it('rejects malformed JSON', () => {
      const result = convertJsonYaml('{"name": "Ada",}', 'json-to-yaml');

      expect(result.ok).toBe(false);
    });

    it('rejects JSON numbers outside the finite JavaScript range', () => {
      const result = convertJsonYaml('{"value": 1e999}', 'json-to-yaml');

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('finite number range');
    });

    it('preserves special object keys such as __proto__', () => {
      const raw = '{"__proto__":{"safe":true},"constructor":"value"}';
      const result = convertJsonYaml(raw, 'json-to-yaml');

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(YAML.parse(result.data.convertedText)).toEqual(JSON.parse(raw));
    });
  });

  describe('round-trip conversion', () => {
    it('preserves nested data through YAML to JSON to YAML', () => {
      const original = {
        user: {
          name: 'Ada',
          active: true,
          preferences: {
            theme: 'dark',
            notifications: false,
          },
        },
        scores: [10, 20, 30],
        empty: {},
        missing: null,
      };

      const yamlInput = YAML.stringify(original);
      const jsonResult = convertJsonYaml(yamlInput, 'yaml-to-json');

      expect(jsonResult.ok).toBe(true);
      if (!jsonResult.ok) return;

      const yamlResult = convertJsonYaml(
        jsonResult.data.convertedText,
        'json-to-yaml',
      );

      expect(yamlResult.ok).toBe(true);
      if (!yamlResult.ok) return;

      expect(YAML.parse(yamlResult.data.convertedText)).toEqual(original);
    });
  });
});
