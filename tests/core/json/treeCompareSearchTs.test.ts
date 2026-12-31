import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  compareJsonDocuments,
  generateTypeScriptFromJson,
  searchJsonText,
} from '../../../src/core/json';

describe('JSON Compare, Search, and TypeScript generation', () => {
  describe('JSON Compare', () => {
    it('compares structurally, ignoring object key order while preserving array order', () => {
      const identicalReordered = compareJsonDocuments(
        '{"b":2,"a":1}',
        '{"a":1,"b":2}',
      );

      expect(identicalReordered.ok).toBe(true);

      if (!identicalReordered.ok) return;

      expect(identicalReordered.data.identical).toBe(true);
      expect(identicalReordered.data.totalDifferences).toBe(0);

      const left = JSON.stringify({
        name: 'Ada',
        nullable: null,
        nested: { active: true },
        items: [1, 2],
      });

      const right = JSON.stringify({
        name: 'Grace',
        addedField: 'new',
        nested: { active: false },
        items: [2, 1],
      });

      const result = compareJsonDocuments(left, right);

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.identical).toBe(false);

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'nullable',
          kind: 'removed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'addedField',
          kind: 'added',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'name',
          kind: 'changed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'nested.active',
          kind: 'changed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'items[0]',
          kind: 'changed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'items[1]',
          kind: 'changed',
        }),
      );
    });

    it('reports all four difference kinds with correct counts', () => {
      const left = JSON.stringify({
        removed: 'old',
        changed: 10,
        typeChanged: 123,
        unchanged: true,
      });

      const right = JSON.stringify({
        added: 'new',
        changed: 20,
        typeChanged: '123',
        unchanged: true,
      });

      const result = compareJsonDocuments(left, right);

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.addedCount).toBe(1);
      expect(result.data.removedCount).toBe(1);
      expect(result.data.changedCount).toBe(1);
      expect(result.data.typeChangedCount).toBe(1);
      expect(result.data.totalDifferences).toBe(4);

      expect(result.data.differences).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: 'added',
            kind: 'added',
          }),
          expect.objectContaining({
            path: 'removed',
            kind: 'removed',
          }),
          expect.objectContaining({
            path: 'changed',
            kind: 'changed',
          }),
          expect.objectContaining({
            path: 'typeChanged',
            kind: 'type-changed',
          }),
        ]),
      );
    });

    it('preserves complete nested paths for added and removed values', () => {
      const left = JSON.stringify({
        account: {
          profile: {
            name: 'Ada',
            settings: {
              theme: 'dark',
            },
          },
        },
      });

      const right = JSON.stringify({
        account: {
          profile: {
            name: 'Ada',
            preferences: {
              language: 'English',
            },
          },
        },
      });

      const result = compareJsonDocuments(left, right);

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'account.profile.settings',
          kind: 'removed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'account.profile.preferences',
          kind: 'added',
        }),
      );
    });

    it('formats paths safely for keys containing spaces and special characters', () => {
      const left = JSON.stringify({
        account: {
          'display-name': 'Ada',
          'field with spaces': 1,
        },
      });

      const right = JSON.stringify({
        account: {
          'display-name': 'Grace',
          'field with spaces': 2,
        },
      });

      const result = compareJsonDocuments(left, right);

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'account["display-name"]',
          kind: 'changed',
        }),
      );

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'account["field with spaces"]',
          kind: 'changed',
        }),
      );
    });

    it('distinguishes null from a missing property', () => {
      const result = compareJsonDocuments(
        '{"value":null}',
        '{}',
      );

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.removedCount).toBe(1);

      expect(result.data.differences).toContainEqual(
        expect.objectContaining({
          path: 'value',
          kind: 'removed',
          leftType: 'null',
        }),
      );
    });

    it('handles deeply nested JSON without recursive comparison calls', () => {
      const depth = 1500;

      let left = '1';
      let right = '2';

      for (let i = 0; i < depth; i += 1) {
        left = `{"level":${left}}`;
        right = `{"level":${right}}`;
      }

      const result = compareJsonDocuments(left, right);

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      expect(result.data.identical).toBe(false);
      expect(result.data.totalDifferences).toBe(1);
      expect(result.data.changedCount).toBe(1);

      const expectedPath = Array.from(
        { length: depth },
        () => 'level',
      ).join('.');

      expect(result.data.differences[0]?.path).toBe(expectedPath);
    });

    it('keeps detailed difference storage bounded for wide documents', () => {
      const differenceCount = 15_000;

      const left: Record<string, number> = {};
      const right: Record<string, number> = {};

      for (let i = 0; i < differenceCount; i += 1) {
        left[`field${i}`] = i;
        right[`field${i}`] = i + 1;
      }

      const result = compareJsonDocuments(
        JSON.stringify(left),
        JSON.stringify(right),
      );

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      // Traversal should complete, so aggregate counts remain exact.
      expect(result.data.comparisonComplete).toBe(true);
      expect(result.data.totalDifferences).toBe(differenceCount);
      expect(result.data.changedCount).toBe(differenceCount);

      // Detailed results must be capped independently of total counts.
      expect(result.data.differencesTruncated).toBe(true);
      expect(result.data.differences.length).toBeLessThan(
        result.data.totalDifferences,
      );

      expect(result.data.identical).toBe(false);
    });

    it('does not report invalid JSON as a successful comparison', () => {
      const result = compareJsonDocuments(
        '{"valid":true}',
        '{"broken":',
      );

      expect(result.ok).toBe(false);

      if (result.ok) return;

      expect(result.error).toContain('JSON B error');
    });
  });

  describe('JSON Search', () => {
    const doc = JSON.stringify({
      user: {
        roleName: 'Admin',
        retries: 42,
        verified: true,
      },
      tags: ['admin-panel', 'user'],
    });

    it('searches keys and strings with case-sensitivity support', () => {
      const insensitive = searchJsonText(doc, {
        query: 'admin',
        caseSensitive: false,
        scopes: {
          keys: true,
          strings: true,
          numbers: true,
          booleans: true,
        },
      });

      expect(insensitive.ok && insensitive.data.totalMatches).toBe(2);

      const sensitive = searchJsonText(doc, {
        query: 'Admin',
        caseSensitive: true,
        scopes: {
          keys: true,
          strings: true,
          numbers: true,
          booleans: true,
        },
      });

      expect(sensitive.ok && sensitive.data.totalMatches).toBe(1);
    });

    it('searches numbers and booleans in their respective scopes', () => {
      const numMatch = searchJsonText(doc, {
        query: '42',
        caseSensitive: false,
        scopes: {
          keys: false,
          strings: false,
          numbers: true,
          booleans: false,
        },
      });

      expect(numMatch.ok && numMatch.data.matches[0]?.path).toBe(
        'user.retries',
      );

      const boolMatch = searchJsonText(doc, {
        query: 'true',
        caseSensitive: false,
        scopes: {
          keys: false,
          strings: false,
          numbers: false,
          booleans: true,
        },
      });

      expect(boolMatch.ok && boolMatch.data.matches[0]?.path).toBe(
        'user.verified',
      );
    });

    it('returns zero matches when the query is absent', () => {
      const result = searchJsonText(doc, {
        query: 'nonexistent-xyz',
        caseSensitive: false,
        scopes: {
          keys: true,
          strings: true,
          numbers: true,
          booleans: true,
        },
      });

      expect(result.ok && result.data.totalMatches).toBe(0);
    });
  });

  describe('TypeScript generation', () => {
    it('generates valid interfaces with nested objects, nullables, and optional array fields', () => {
      const sample = JSON.stringify({
        id: 1,
        profile: {
          'display-name': 'Ada',
          bio: null,
        },
        events: [
          { code: 'A1', count: 5 },
          { code: 'B2', note: 'extra' },
        ],
      });

      const result = generateTypeScriptFromJson(sample, {
        rootName: 'UserPayload',
      });

      expect(result.ok).toBe(true);

      if (!result.ok) return;

      const { code } = result.data;

      expect(code).toContain('export interface UserPayload');
      expect(code).toContain('export interface Profile');
      expect(code).toContain('export interface EventsItem');
      expect(code).toContain('"display-name": string;');
      expect(code).toContain('bio: null;');
      expect(code).toContain('count?: number;');
      expect(code).toContain('note?: string;');

      const transpiled = ts.transpileModule(code, {
        reportDiagnostics: true,
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
        },
      });

      expect(transpiled.diagnostics ?? []).toHaveLength(0);
    });
  });
});