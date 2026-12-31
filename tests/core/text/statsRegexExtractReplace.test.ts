
import { describe, expect, it } from 'vitest';
import {
  computeTextStatistics,
  extractEmailsAndUrls,
  findAndReplaceText,
  runRegexTest,
} from '../../../src/core/text';
import {
  executeRegexWithTimeout,
  type WorkerLike,
} from '../../../src/workers/regexWorkerClient';

describe('Text Statistics, Regex Tester, Extractor, and Find/Replace', () => {
  it('computes accurate statistics for empty, multi-paragraph, punctuation, and Unicode/emoji inputs', () => {
    const empty = computeTextStatistics('');
    expect(empty.charactersWithSpaces).toBe(0);
    expect(empty.wordCount).toBe(0);
    expect(empty.lineCount).toBe(0);
    expect(empty.paragraphCount).toBe(0);

    const sample = 'Hello   world! 🚀\n---\n\nSecond paragraph, café.';
    const stats = computeTextStatistics(sample, 200);
    expect(stats.wordCount).toBe(5);
    expect(stats.lineCount).toBe(4);
    expect(stats.paragraphCount).toBe(2);
    expect(stats.charactersWithSpaces).toBe(45);
    expect(stats.charactersWithoutSpaces).toBe(36);
    expect(stats.estimatedReadingLabel).toContain('est.');
  });

  it('tests regex patterns, capture groups, flags, zero-length matches, replacements, and timeouts', async () => {
    const valid = runRegexTest({
      pattern: '(\\w+)-(\\d+)',
      flags: { global: true, ignoreCase: true, multiline: false, dotAll: false, unicode: true },
      testText: 'Order A-12 and b-34',
      includeReplacement: true,
      replacementPattern: '$1:$2',
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.totalMatches).toBe(2);
      expect(valid.data.matches[0]?.groups).toEqual(['A', '12']);
      expect(valid.data.replacedText).toBe('Order A:12 and b:34');
    }

    const zeroLen = runRegexTest({
      pattern: '^',
      flags: { global: true, ignoreCase: false, multiline: true, dotAll: false, unicode: false },
      testText: 'line1\nline2',
    });
    expect(zeroLen.ok && zeroLen.data.totalMatches).toBe(2);

    const invalid = runRegexTest({
      pattern: '[unclosed',
      flags: { global: true, ignoreCase: false, multiline: false, dotAll: false, unicode: false },
      testText: 'abc',
    });
    expect(invalid.ok).toBe(false);

    // Timeout simulation with a worker that never responds.
    let terminated = false;
    const hangingWorkerFactory = (): WorkerLike => ({
      onmessage: null,
      onerror: null,
      postMessage: () => {
        // Intentionally never responds.
      },
      terminate: () => {
        terminated = true;
      },
    });

    const timedOutRes = await executeRegexWithTimeout(
      {
        pattern: '(a+)+b',
        flags: { global: true, ignoreCase: false, multiline: false, dotAll: false, unicode: false },
        testText: 'aaaaaaaaaaaaaaaaaaaa!',
      },
      25,
      hangingWorkerFactory,
    );

    expect(terminated).toBe(true);
    expect(timedOutRes.ok).toBe(false);
    if (!timedOutRes.ok) {
      expect(timedOutRes.timedOut).toBe(true);
      expect(timedOutRes.error).toContain('time limit');
    }
  });

  it('handles regex worker creation and message-send failures safely', async () => {
    const options = {
      pattern: 'hello',
      flags: {
        global: true,
        ignoreCase: false,
        multiline: false,
        dotAll: false,
        unicode: false,
      },
      testText: 'hello world',
    };

    // Worker unavailable.
    const unavailable = await executeRegexWithTimeout(
      options,
      100,
      () => null,
    );

    expect(unavailable.ok).toBe(false);
    if (!unavailable.ok) {
      expect(unavailable.timedOut).toBe(false);
      expect(unavailable.error).toContain('could not be started');
    }

    // Worker construction fails.
    const constructionFailure = await executeRegexWithTimeout(
      options,
      100,
      () => {
        throw new Error('Worker construction failed');
      },
    );

    expect(constructionFailure.ok).toBe(false);
    if (!constructionFailure.ok) {
      expect(constructionFailure.timedOut).toBe(false);
      expect(constructionFailure.error).toContain('could not be started');
    }

    // Worker exists, but postMessage fails.
    let terminated = false;

    const sendFailureWorker: WorkerLike = {
      onmessage: null,
      onerror: null,
      postMessage: () => {
        throw new Error('Message sending failed');
      },
      terminate: () => {
        terminated = true;
      },
    };

    const sendFailure = await executeRegexWithTimeout(
      options,
      100,
      () => sendFailureWorker,
    );

    expect(terminated).toBe(true);
    expect(sendFailure.ok).toBe(false);

    if (!sendFailure.ok) {
      expect(sendFailure.timedOut).toBe(false);
      expect(sendFailure.error).toContain('could not be sent');
    }
  });

  it('extracts emails and HTTP/HTTPS URLs cleanly with deduplication and punctuation trimming', () => {
    const text =
      'Reach Ada@Example.com, ada@example.com or visit (https://en.wikipedia.org/wiki/Ada_(programming)) and http://test.org/docs.';

    const both = extractEmailsAndUrls(text, {
      mode: 'both',
      deduplicate: true,
      caseInsensitiveEmails: true,
    });
    expect(both.emailCount).toBe(1);
    expect(both.urlCount).toBe(2);
    expect(both.items.map((i) => i.value)).toEqual([
      'Ada@Example.com',
      'https://en.wikipedia.org/wiki/Ada_(programming)',
      'http://test.org/docs',
    ]);

    const none = extractEmailsAndUrls('plain text only', { mode: 'both' });
    expect(none.items).toHaveLength(0);
  });

  it('performs literal and regex find/replace with replace-first, replace-all, whole-word, and error guards', () => {
    const source = 'cat scatter Cat';

    const preview = findAndReplaceText(
      source,
      { findText: 'cat', replaceText: 'dog', useRegex: false, caseSensitive: false, wholeWord: true },
      'preview',
    );
    expect(preview.ok && preview.data.matchCount).toBe(2);
    expect(preview.ok && preview.data.outputText).toBe(source);

    const firstOnly = findAndReplaceText(
      source,
      { findText: 'cat', replaceText: 'dog', useRegex: false, caseSensitive: false, wholeWord: true },
      'replace-first',
    );
    expect(firstOnly.ok && firstOnly.data.outputText).toBe('dog scatter Cat');

    const replaceAll = findAndReplaceText(
      source,
      { findText: 'cat', replaceText: 'dog', useRegex: false, caseSensitive: false, wholeWord: true },
      'replace-all',
    );
    expect(replaceAll.ok && replaceAll.data.outputText).toBe('dog scatter dog');

    expect(
      findAndReplaceText(
        source,
        { findText: '', replaceText: 'x', useRegex: false, caseSensitive: true, wholeWord: false },
        'replace-all',
      ).ok,
    ).toBe(false);

    expect(
      findAndReplaceText(
        source,
        { findText: '(', replaceText: 'x', useRegex: true, caseSensitive: true, wholeWord: false },
        'replace-all',
      ).ok,
    ).toBe(false);
  });
});
