import { describe, expect, it,vi } from 'vitest';
import {
  generateLoremIpsum,
  generateUuidBatch,
  UUID_MAX_BATCH_SIZE,
} from '../../../src/core/quick';

const UUID_V4_LOWER_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('UUID v4 Generator', () => {
  it('generates valid RFC 4122 UUID v4 strings via native randomUUID and fallback paths', () => {
    const nativeBatch = generateUuidBatch({ count: 100 });
    expect(nativeBatch.ok).toBe(true);
    if (!nativeBatch.ok) return;

    expect(nativeBatch.data.uuids).toHaveLength(100);
    expect(new Set(nativeBatch.data.uuids).size).toBe(100);
    for (const id of nativeBatch.data.uuids) {
      expect(UUID_V4_LOWER_REGEX.test(id)).toBe(true);
    }

    const fallbackBatch = generateUuidBatch({
      count: 25,
      uppercase: true,
      forceFallback: true,
    });
    expect(fallbackBatch.ok).toBe(true);
    if (!fallbackBatch.ok) return;

    expect(fallbackBatch.data.methodUsed).toBe('crypto.getRandomValues-fallback');
    expect(new Set(fallbackBatch.data.uuids).size).toBe(25);
    for (const id of fallbackBatch.data.uuids) {
      expect(id).toBe(id.toUpperCase());
      expect(UUID_V4_LOWER_REGEX.test(id.toLowerCase())).toBe(true);
    }
  });

  it('rejects invalid batch counts cleanly', () => {
    expect(generateUuidBatch({ count: 0 }).ok).toBe(false);
    expect(generateUuidBatch({ count: -3 }).ok).toBe(false);
    expect(generateUuidBatch({ count: 2.5 }).ok).toBe(false);
    expect(generateUuidBatch({ count: UUID_MAX_BATCH_SIZE + 1 }).ok).toBe(false);
  });
    it('supports the minimum and maximum batch sizes', () => {
    const minimum = generateUuidBatch({ count: 1 });
    const maximum = generateUuidBatch({ count: UUID_MAX_BATCH_SIZE });

    expect(minimum.ok).toBe(true);
    expect(maximum.ok).toBe(true);

    if (minimum.ok) {
      expect(minimum.data.uuids).toHaveLength(1);
    }

    if (maximum.ok) {
      expect(maximum.data.uuids).toHaveLength(UUID_MAX_BATCH_SIZE);
      expect(new Set(maximum.data.uuids).size).toBe(UUID_MAX_BATCH_SIZE);
    }
  });

  it('returns a clean error when Web Crypto is unavailable', () => {
    vi.stubGlobal('crypto', undefined);

    try {
      const result = generateUuidBatch({ count: 1 });

      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error).toContain('Web Crypto API is unavailable');
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('returns a clean error when secure UUID generation throws', () => {
    const failingCrypto = {
      randomUUID: () => {
        throw new Error('Crypto operation failed');
      },
      getRandomValues: () => {
        throw new Error('Crypto operation failed');
      },
    } as unknown as Crypto;

    vi.stubGlobal('crypto', failingCrypto);

    try {
      const result = generateUuidBatch({ count: 1 });

      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error).toContain('Secure UUID generation failed');
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Lorem Ipsum Generator', () => {
  it('generates exact word, sentence, and paragraph counts', () => {
    const words = generateLoremIpsum({
      unit: 'words',
      quantity: 12,
      startWithClassicIntro: true,
    });

    expect(words.ok).toBe(true);

    if (words.ok) {
      expect(words.data.wordCount).toBe(12);
      expect(words.data.outputText.startsWith('Lorem ipsum dolor sit amet')).toBe(
        true,
      );
    }

    const sentences = generateLoremIpsum({
      unit: 'sentences',
      quantity: 5,
      startWithClassicIntro: true,
    });

    expect(sentences.ok).toBe(true);

    if (sentences.ok) {
      expect(sentences.data.sentenceCount).toBe(5);
      expect(sentences.data.outputText.startsWith('Lorem ipsum dolor sit amet')).toBe(
        true,
      );
      expect(sentences.data.outputText).toContain(
        'Sed do eiusmod tempor incididunt',
      );
    }

    const paragraphs = generateLoremIpsum({
      unit: 'paragraphs',
      quantity: 3,
      startWithClassicIntro: false,
      seedOffset: 2,
    });

    expect(paragraphs.ok).toBe(true);

    if (paragraphs.ok) {
      expect(paragraphs.data.paragraphCount).toBe(3);
      expect(paragraphs.data.outputText.split('\n\n')).toHaveLength(3);
      expect(paragraphs.data.sentenceCount).toBe(12);
    }
  });

  it('supports maximum quantities for all generation modes', () => {
    const maxWords = generateLoremIpsum({
      unit: 'words',
      quantity: 500,
      startWithClassicIntro: true,
    });

    const maxSentences = generateLoremIpsum({
      unit: 'sentences',
      quantity: 100,
      startWithClassicIntro: true,
    });

    const maxParagraphs = generateLoremIpsum({
      unit: 'paragraphs',
      quantity: 25,
      startWithClassicIntro: true,
    });

    expect(maxWords.ok).toBe(true);
    expect(maxSentences.ok).toBe(true);
    expect(maxParagraphs.ok).toBe(true);

    if (maxWords.ok) {
      expect(maxWords.data.wordCount).toBe(500);
    }

    if (maxSentences.ok) {
      expect(maxSentences.data.sentenceCount).toBe(100);
    }

    if (maxParagraphs.ok) {
      expect(maxParagraphs.data.paragraphCount).toBe(25);
      expect(maxParagraphs.data.sentenceCount).toBe(100);
    }
  });

  it('rejects zero, fractional, and out-of-range quantities', () => {
    expect(
      generateLoremIpsum({
        unit: 'words',
        quantity: 0,
        startWithClassicIntro: true,
      }).ok,
    ).toBe(false);

    expect(
      generateLoremIpsum({
        unit: 'paragraphs',
        quantity: 99,
        startWithClassicIntro: true,
      }).ok,
    ).toBe(false);

    expect(
      generateLoremIpsum({
        unit: 'sentences',
        quantity: 1.5,
        startWithClassicIntro: false,
      }).ok,
    ).toBe(false);

    expect(
      generateLoremIpsum({
        unit: 'words',
        quantity: Number.NaN,
        startWithClassicIntro: true,
      }).ok,
    ).toBe(false);

    expect(
      generateLoremIpsum({
        unit: 'words',
        quantity: Number.POSITIVE_INFINITY,
        startWithClassicIntro: true,
      }).ok,
    ).toBe(false);
  });

  it('rejects unsupported generation units without throwing', () => {
    const result = generateLoremIpsum({
      unit: 'invalid' as never,
      quantity: 5,
      startWithClassicIntro: true,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('valid generation type');
    }
  });

  it('handles classic and non-classic openings correctly', () => {
    const classic = generateLoremIpsum({
      unit: 'sentences',
      quantity: 3,
      startWithClassicIntro: true,
    });

    const nonClassic = generateLoremIpsum({
      unit: 'sentences',
      quantity: 3,
      startWithClassicIntro: false,
      seedOffset: 1,
    });

    expect(classic.ok).toBe(true);
    expect(nonClassic.ok).toBe(true);

    if (classic.ok) {
      expect(classic.data.outputText.startsWith('Lorem ipsum')).toBe(true);
    }

    if (nonClassic.ok) {
      expect(nonClassic.data.outputText.startsWith('Sed do eiusmod')).toBe(
        true,
      );
    }
  });

  it('produces different deterministic variations with different seed offsets', () => {
    const first = generateLoremIpsum({
      unit: 'paragraphs',
      quantity: 3,
      startWithClassicIntro: false,
      seedOffset: 0,
    });

    const second = generateLoremIpsum({
      unit: 'paragraphs',
      quantity: 3,
      startWithClassicIntro: false,
      seedOffset: 1,
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);

    if (first.ok && second.ok) {
      expect(first.data.outputText).not.toBe(second.data.outputText);
    }
  });

  it('normalizes invalid seed offsets safely', () => {
    const normal = generateLoremIpsum({
      unit: 'words',
      quantity: 20,
      startWithClassicIntro: false,
      seedOffset: 0,
    });

    const invalidOffset = generateLoremIpsum({
      unit: 'words',
      quantity: 20,
      startWithClassicIntro: false,
      seedOffset: Number.NaN,
    });

    expect(normal.ok).toBe(true);
    expect(invalidOffset.ok).toBe(true);

    if (normal.ok && invalidOffset.ok) {
      expect(invalidOffset.data.outputText).toBe(normal.data.outputText);
    }
  });
});
