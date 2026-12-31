import { describe, expect, it } from 'vitest';
import {
  decodeUtf8Base64,
  encodeUtf8Base64,
  escapeHtmlText,
  transformBase64,
  transformHtmlEntities,
  transformUrlText,
  unescapeHtmlText,
} from '../../../src/core/dev';

describe('URL Encoder / Decoder', () => {
  it('distinguishes component encoding from full URL encoding', () => {
    const rawUrl = 'https://example.com/search?q=hello world&tag=a+b/c';

    const componentRes = transformUrlText(rawUrl, {
      mode: 'encode',
      scope: 'component',
    });
    expect(componentRes.ok).toBe(true);
    if (componentRes.ok) {
      expect(componentRes.data.outputText).toBe(
        'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world%26tag%3Da%2Bb%2Fc',
      );
    }

    const fullUrlRes = transformUrlText(rawUrl, {
      mode: 'encode',
      scope: 'full-url',
    });
    expect(fullUrlRes.ok).toBe(true);
    if (fullUrlRes.ok) {
      expect(fullUrlRes.data.outputText).toBe(
        'https://example.com/search?q=hello%20world&tag=a+b/c',
      );
    }
  });

  it('handles Unicode round-trip and optional + as space on decode', () => {
    const original = 'café 🚀 & 100% ready';
    const encoded = transformUrlText(original, {
      mode: 'encode',
      scope: 'component',
    });
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;

    const decoded = transformUrlText(encoded.data.outputText, {
      mode: 'decode',
      scope: 'component',
    });
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.outputText).toBe(original);
    }

    const formDecoded = transformUrlText('hello+world%21', {
      mode: 'decode',
      scope: 'component',
      plusAsSpace: true,
    });
    expect(formDecoded.ok).toBe(true);
    if (formDecoded.ok) {
      expect(formDecoded.data.outputText).toBe('hello world!');
    }
  });

  it('returns an error on malformed percent sequences and handles empty input safely', () => {
    const empty = transformUrlText('', { mode: 'decode', scope: 'component' });
    expect(empty.ok).toBe(true);
    if (empty.ok) expect(empty.data.outputText).toBe('');

    const invalid = transformUrlText('bad%2Gvalue%', {
      mode: 'decode',
      scope: 'component',
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error).toContain('Malformed percent-encoded URL input');
    }
  });
});
  it('does not convert plus signs in full URL mode', () => {
  const result = transformUrlText('/search?q=hello+world', {
    mode: 'decode',
    scope: 'full-url',
    plusAsSpace: true,
  });

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.outputText).toBe('/search?q=hello+world');
  }
});

it('preserves percent-encoded reserved delimiters in full URL mode', () => {
  const result = transformUrlText('https://example.com/a%2Fb', {
    mode: 'decode',
    scope: 'full-url',
  });

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.outputText).toBe('https://example.com/a%2Fb');
  }
});

it('reports invalid Unicode separately from malformed encoded input', () => {
  const result = transformUrlText('\uD800', {
    mode: 'encode',
    scope: 'component',
  });

  expect(result.ok).toBe(false);

  if (!result.ok) {
    expect(result.error).toContain('invalid Unicode');
    expect(result.error).not.toContain('Malformed percent-encoded');
  }
});
describe('UTF-8 Safe Base64 Encoder / Decoder', () => {
  it('round-trips ASCII and multi-byte UTF-8 text accurately', () => {
    const sample = 'Hello, WORKBENCH! Café — 日本語 🚀';
    const encoded = encodeUtf8Base64(sample);
    expect(encoded.notice.toLowerCase()).toContain('not encryption');
    expect(encoded.inputBytes).toBe(new TextEncoder().encode(sample).length);

    const decoded = decodeUtf8Base64(encoded.outputText);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.outputText).toBe(sample);
      expect(decoded.data.outputBytes).toBe(encoded.inputBytes);
    }
  });

it('rejects misplaced and incorrect Base64 padding', () => {
  for (const value of ['=YQ==', 'Y=Q=', 'YQ=', 'YQ===']) {
    expect(decodeUtf8Base64(value).ok).toBe(false);
  }
});

it('accepts valid padded and unpadded Base64URL input', () => {
  const padded = decodeUtf8Base64('YQ==', true);
  const unpadded = decodeUtf8Base64('YQ', true);

  expect(padded.ok).toBe(true);
  expect(unpadded.ok).toBe(true);

  if (padded.ok) expect(padded.data.outputText).toBe('a');
  if (unpadded.ok) expect(unpadded.data.outputText).toBe('a');
});

it('rejects standard Base64 characters in Base64URL mode', () => {
  expect(decodeUtf8Base64('+w==', true).ok).toBe(false);
  expect(decodeUtf8Base64('/w==', true).ok).toBe(false);
});

it('rejects invalid UTF-8 byte sequences', () => {
  expect(decodeUtf8Base64('/w==').ok).toBe(false);
});

it('rejects non-canonical trailing bits', () => {
  expect(decodeUtf8Base64('YR==').ok).toBe(false);
  expect(decodeUtf8Base64('YWJ=').ok).toBe(false);
});

it('handles whitespace in Base64 input', () => {
  const result = decodeUtf8Base64('SGVs\nbG8gV29y\nbGQ=');

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.outputText).toBe('Hello World');
  }
});


  it('supports Base64URL encoding and decoding without padding', () => {
    const sample = '{"sub":"user_123","emoji":"🚀"}';
    const encoded = transformBase64(sample, { mode: 'encode', urlSafe: true });
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;

    expect(encoded.data.outputText).not.toContain('+');
    expect(encoded.data.outputText).not.toContain('/');
    expect(encoded.data.outputText).not.toContain('=');

    const decoded = transformBase64(encoded.data.outputText, {
      mode: 'decode',
      urlSafe: true,
    });
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.outputText).toBe(sample);
    }
  });

  it('rejects invalid characters, bad length/padding, and handles empty input', () => {
    const empty = decodeUtf8Base64('   ');
    expect(empty.ok).toBe(true);
    if (empty.ok) expect(empty.data.outputText).toBe('');

    const badChars = decodeUtf8Base64('abc$def=');
    expect(badChars.ok).toBe(false);

    const badMod4 = decodeUtf8Base64('abcde', true);
    expect(badMod4.ok).toBe(false);

    const badStdPad = decodeUtf8Base64('YWJjZA');
    expect(badStdPad.ok).toBe(false);
  });
});

describe('HTML Escape / Unescape', () => {
  it('escapes all 5 sensitive HTML characters cleanly', () => {
    const input = `<div class="note" data-x='a & b'>Tom & Jerry</div>`;
    const res = escapeHtmlText(input);
    expect(res.outputText).toBe(
      '&lt;div class=&quot;note&quot; data-x=&#39;a &amp; b&#39;&gt;Tom &amp; Jerry&lt;/div&gt;',
    );
    expect(res.replacementCount).toBe(10);
  });

  it('decodes named, decimal, and hex numeric entities in a single pass without executing HTML', () => {
    const input =
      '&lt;script&gt;alert(&quot;hi&quot;)&lt;/script&gt; &copy; &#128640; &#x1F680; &mdash; &amp;lt;';
    const res = unescapeHtmlText(input);
    expect(res.outputText).toBe('<script>alert("hi")</script> © 🚀 🚀 — &lt;');
    expect(res.unrecognizedEntityCount).toBe(0);
  });

it('treats named entities as case-sensitive', () => {
  const result = unescapeHtmlText('&copy; &COPY;');

  expect(result.outputText).toBe('© &COPY;');
  expect(result.replacementCount).toBe(1);
  expect(result.unrecognizedEntityCount).toBe(1);
});

it('does not resolve inherited JavaScript object properties as entities', () => {
  const result = unescapeHtmlText(
    '&toString; &constructor; &hasOwnProperty;',
  );

  expect(result.outputText).toBe(
    '&toString; &constructor; &hasOwnProperty;',
  );
  expect(result.replacementCount).toBe(0);
  expect(result.unrecognizedEntityCount).toBe(3);
});

it('preserves invalid Unicode numeric references', () => {
  const result = unescapeHtmlText(
    '&#0; &#xD800; &#x110000;',
  );

  expect(result.outputText).toBe(
    '&#0; &#xD800; &#x110000;',
  );
  expect(result.replacementCount).toBe(0);
  expect(result.unrecognizedEntityCount).toBe(3);
});


  it('preserves unrecognized or out-of-range numeric entities gracefully', () => {
    const res = transformHtmlEntities(
      '&unknownentity; &#xD800; &#99999999; &#0; &amp;',
      'unescape',
    );
    expect(res.outputText).toBe('&unknownentity; &#xD800; &#99999999; &#0; &');
    expect(res.replacementCount).toBe(1);
    expect(res.unrecognizedEntityCount).toBe(4);
  });
});
