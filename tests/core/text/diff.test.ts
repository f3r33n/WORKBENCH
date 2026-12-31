import { describe, expect, it } from 'vitest';
import { diffTextLines } from '../../../src/core/text';

describe('Text Diff', () => {
  it('handles identical inputs and empty inputs accurately', () => {
    const identical = diffTextLines('line 1\nline 2', 'line 1\nline 2');
    expect(identical.identical).toBe(true);
    expect(identical.addedCount).toBe(0);
    expect(identical.removedCount).toBe(0);
    expect(identical.changedCount).toBe(0);
    expect(identical.unchangedCount).toBe(2);

    const bothEmpty = diffTextLines('', '');
    expect(bothEmpty.identical).toBe(true);
    expect(bothEmpty.entries).toHaveLength(0);

    const addedFromEmpty = diffTextLines('', 'alpha\nbeta');
    expect(addedFromEmpty.addedCount).toBe(2);
  });

  it('detects insertions near the beginning without misaligning subsequent unchanged lines', () => {
    const original = 'alpha\nbeta\ngamma\ndelta';
    const modified = 'intro\nalpha\nbeta\ngamma\ndelta';

    const res = diffTextLines(original, modified);
    expect(res.identical).toBe(false);
    expect(res.addedCount).toBe(1);
    expect(res.removedCount).toBe(0);
    expect(res.changedCount).toBe(0);
    expect(res.unchangedCount).toBe(4);
    expect(res.entries[0]).toMatchObject({ kind: 'added', rightText: 'intro' });
  });

  it('detects removed, modified, and completely different lines', () => {
    const modified = diffTextLines('a\nb\nc\nd', 'a\nB-edit\nd');
    expect(modified.changedCount).toBe(1);
    expect(modified.removedCount).toBe(1);
    expect(modified.unchangedCount).toBe(2);

    const totallyDifferent = diffTextLines('one\ntwo', 'three\nfour\nfive');
    expect(totallyDifferent.changedCount).toBe(2);
    expect(totallyDifferent.addedCount).toBe(1);
    expect(totallyDifferent.unchangedCount).toBe(0);
  });

  it('supports whitespace-ignoring and case-insensitive comparisons without altering original lines', () => {
    const res = diffTextLines('  Hello  \nWorld', 'hello\nWORLD', {
      ignoreEdgeWhitespace: true,
      caseSensitive: false,
    });
    expect(res.identical).toBe(true);
    expect(res.entries[0]?.leftText).toBe('  Hello  ');
    expect(res.entries[0]?.rightText).toBe('hello');
  });
});
