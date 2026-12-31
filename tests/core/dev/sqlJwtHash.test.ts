import { describe, expect, it } from 'vitest';
import {
  decodeJwtToken,
  encodeUtf8Base64,
  formatSqlQuery,
  generateCryptoHash,
} from '../../../src/core/dev';

function makeSampleJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  signature = 'sample_sig_segment',
): string {
  const h = encodeUtf8Base64(JSON.stringify(header), true).outputText;
  const p = encodeUtf8Base64(JSON.stringify(payload), true).outputText;
  return `${h}.${p}.${signature}`;
}

describe('SQL Formatter', () => {
  it('formats standard and compact styles across clauses while preserving string literals and comments', () => {
    const raw =
      `-- fetch active users\nselect id, name, 'SELECT FROM WHERE' as literal_text from users u left join orders o on u.id = o.user_id /* inline note */ where u.active = 1 and o.total >= 50 group by id, name order by name asc limit 10;`;

    const standard = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(standard.disclaimer.toLowerCase()).toContain('does not validate sql syntax');
    expect(standard.outputText).toContain('-- fetch active users');
    expect(standard.outputText).toContain("'SELECT FROM WHERE'");
    expect(standard.outputText).toContain('/* inline note */');
    expect(standard.outputText).toContain('LEFT JOIN orders o');
    expect(standard.outputText).toContain('GROUP BY id,\n  name');
    expect(standard.outputText).toContain('ORDER BY name ASC');
    expect(standard.outputText).toContain('LIMIT 10;');

    const compact = formatSqlQuery(raw, {
      style: 'compact',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });
    expect(compact.outputText).toContain('SELECT id, name,');
    expect(compact.outputText).toContain("'SELECT FROM WHERE'");

    const minified = formatSqlQuery(raw, {
      style: 'minify',
      keywordCase: 'preserve',
    });
    expect(minified.outputText).toContain('select id, name,');
    expect(minified.outputText).toContain("'SELECT FROM WHERE'");
    expect(minified.outputText.split('\n')).toHaveLength(2);
  });

  it('handles subqueries and quoted identifiers safely', () => {
    const raw =
      'select "Select", `from` from [My Table] where id in (select user_id from admins where role = \'owner\')';
    const res = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 4,
      keywordCase: 'uppercase',
    });
    expect(res.outputText).toContain('"Select"');
    expect(res.outputText).toContain('`from`');
    expect(res.outputText).toContain('[My Table]');
    expect(res.outputText).toContain("role = 'owner'");
  });
});

describe('SQL Formatter edge cases', () => {
  it('preserves escaped SQL string quotes and bracket identifiers', () => {
    const raw =
      "select [My]]Table], 'it''s SELECT text', E'line\\nvalue' from users";

    const result = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain('[My]]Table]');
    expect(result.outputText).toContain("'it''s SELECT text'");
    expect(result.outputText).toContain("E'line\\nvalue'");
  });

  it('preserves PostgreSQL dollar-quoted string contents', () => {
    const raw =
      "select $$SELECT FROM -- not a comment$$ as body, $tag$WHERE id = 1$tag$ as query_text from logs";

    const result = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain(
      '$$SELECT FROM -- not a comment$$',
    );
    expect(result.outputText).toContain('$tag$WHERE id = 1$tag$');
  });

  it('handles nested subqueries and parentheses without changing their contents', () => {
    const raw =
      'select id from users where id in (select user_id from memberships where group_id in (select id from groups))';

    const result = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain('IN (');
    expect(result.outputText).toContain('SELECT user_id');
    expect(result.outputText).toContain('SELECT id');
    expect(result.outputText).toContain('FROM groups');
    expect(result.outputText).toMatch(/\)\s*\)/);
 });

  it('preserves line and nested block comments', () => {
    const raw =
      'select id /* outer /* nested */ still outer */ from users -- active users\rwhere active = 1';

    const result = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain(
      '/* outer /* nested */ still outer */',
    );
    expect(result.outputText).toContain('-- active users');
    expect(result.outputText).toContain('WHERE active = 1');
  });

  it('keeps separate SQL statements separated in standard formatting', () => {
    const raw =
      'select id from users; update users set active = 0 where id = 5;';

    const result = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain('SELECT id');
    expect(result.outputText).toContain('UPDATE users');
    expect(result.outputText).toContain('SET active = 0');
    expect(result.outputText).toContain(';\n\nUPDATE');
  });

  it('keeps compact formatting less expanded than standard formatting', () => {
    const raw =
      'select id, name from users where active = 1 and verified = 1 order by name';

    const standard = formatSqlQuery(raw, {
      style: 'standard',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    const compact = formatSqlQuery(raw, {
      style: 'compact',
      indentSpaces: 2,
      keywordCase: 'uppercase',
    });

    expect(standard.outputText).toContain('\n');
    expect(compact.outputText).toContain('SELECT id, name');
    expect(compact.outputText).toContain('WHERE active = 1 AND verified = 1');
    expect(compact.outputText.split('\n').length).toBeLessThan(
      standard.outputText.split('\n').length,
    );
  });

  it('keeps string literals and comments intact in minified output', () => {
    const raw =
      "select 'a  b; -- text', id from users /* keep  spacing */ where name = 'x''y' -- trailing note\norder by id;";

    const result = formatSqlQuery(raw, {
      style: 'minify',
      keywordCase: 'uppercase',
    });

    expect(result.outputText).toContain("'a  b; -- text'");
    expect(result.outputText).toContain("'x''y'");
    expect(result.outputText).toContain('/* keep  spacing */');
    expect(result.outputText).toContain('-- trailing note\n');
    expect(result.outputText).toContain('ORDER BY id;');
  });
});

describe('JWT Decoder', () => {
  it('decodes header, payload with UTF-8 claims, raw signature, and enforces signatureVerified=false', () => {
    const now = 1_750_000_000;
    const token = makeSampleJwt(
      { alg: 'HS256', typ: 'JWT' },
      {
        iss: 'https://auth.example.test',
        sub: 'user-42',
        aud: ['workbench', 'edge'],
        jti: 'tok-99',
        iat: now - 60,
        exp: now + 3600,
        name: 'Fereen 🚀',
      },
      'rawSigBytesPlaceholder',
    );

    const res = decodeJwtToken(`Bearer ${token}`, now);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.signatureVerified).toBe(false);
    expect(res.data.securityNotice.toLowerCase()).toContain('not performed');
    expect(res.data.header.alg).toBe('HS256');
    expect(res.data.payload.name).toBe('Fereen 🚀');
    expect(res.data.claims.iss).toBe('https://auth.example.test');
    expect(res.data.claims.sub).toBe('user-42');
    expect(res.data.claims.aud).toBe('workbench, edge');
    expect(res.data.claims.jti).toBe('tok-99');
    expect(res.data.signatureSegment).toBe('rawSigBytesPlaceholder');
    expect(res.data.expiryStatus).toBe('active-window');
  });

it('rejects padded, whitespace-containing and invalid Base64URL segments', () => {
  const valid = makeSampleJwt(
    { alg: 'HS256', typ: 'JWT' },
    { sub: 'user-1' },
  );

  const [header, payload, signature] = valid.split('.') as [
    string,
    string,
    string,
  ];

  expect(
    decodeJwtToken(`${header}=.${payload}.${signature}`).ok,
  ).toBe(false);

  expect(
    decodeJwtToken(`${header}.${payload.slice(0, 2)} ${payload.slice(2)}.${signature}`).ok,
  ).toBe(false);

  expect(
    decodeJwtToken(`${header}.${payload}.invalid$signature`).ok,
  ).toBe(false);
});

it('handles zero-valued timestamps and invalid audience array entries safely', () => {
  const token = makeSampleJwt(
    { alg: 'HS256' },
    {
      iat: 0,
      exp: 3600,
      aud: ['workbench', 123, null, 'edge'],
    },
  );

  const result = decodeJwtToken(token, 100);

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.claims.iat?.raw).toBe(0);
    expect(result.data.claims.aud).toBe('workbench, edge');
    expect(result.data.expiryStatus).toBe('active-window');
  }
});

it('prioritizes expiration when exp and nbf are both in the past/future', () => {
  const now = 1_750_000_000;

  const token = makeSampleJwt(
    { alg: 'HS256' },
    {
      exp: now - 100,
      nbf: now + 100,
    },
  );

  const result = decodeJwtToken(token, now);

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.expiryStatus).toBe('expired');
  }
});


  it('detects expired, not-yet-valid, and no-expiry tokens accurately', () => {
    const now = 1_750_000_000;

    const expired = decodeJwtToken(
      makeSampleJwt({ alg: 'RS256' }, { exp: now - 1 }),
      now,
    );
    expect(expired.ok).toBe(true);
    if (expired.ok) expect(expired.data.expiryStatus).toBe('expired');

    const notYetValid = decodeJwtToken(
      makeSampleJwt({ alg: 'RS256' }, { nbf: now + 120, exp: now + 600 }),
      now,
    );
    expect(notYetValid.ok).toBe(true);
    if (notYetValid.ok) expect(notYetValid.data.expiryStatus).toBe('not-yet-valid');

    const noExpiry = decodeJwtToken(
      makeSampleJwt({ alg: 'none' }, { sub: 'anon' }),
      now,
    );
    expect(noExpiry.ok).toBe(true);
    if (noExpiry.ok) expect(noExpiry.data.expiryStatus).toBe('no-expiry');
  });

  it('rejects malformed segment counts, bad Base64URL, and non-JSON payloads', () => {
    expect(decodeJwtToken('').ok).toBe(false);
    expect(decodeJwtToken('only.two').ok).toBe(false);
    expect(decodeJwtToken('invalid$char.abc.sig').ok).toBe(false);

    const notJsonHeader = encodeUtf8Base64('not-json', true).outputText;
    const validPayload = encodeUtf8Base64('{"a":1}', true).outputText;
    expect(decodeJwtToken(`${notJsonHeader}.${validPayload}.sig`).ok).toBe(false);
  });
});

describe('Web Crypto Hash Generator', () => {
  it('matches standard SHA-256, SHA-384, and SHA-512 NIST test vectors', async () => {
    const sha256Empty = await generateCryptoHash('', 'SHA-256');
    expect(sha256Empty.ok).toBe(true);
    if (sha256Empty.ok) {
      expect(sha256Empty.data.hexLower).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      );
      expect(sha256Empty.data.hexLower).toHaveLength(64);
    }

    const sha256Abc = await generateCryptoHash('abc', 'SHA-256');
    expect(sha256Abc.ok).toBe(true);
    if (sha256Abc.ok) {
      expect(sha256Abc.data.hexLower).toBe(
        'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      );
      expect(sha256Abc.data.hexUpper).toBe(sha256Abc.data.hexLower.toUpperCase());
    }

    const sha384Abc = await generateCryptoHash('abc', 'SHA-384');
    expect(sha384Abc.ok).toBe(true);
    if (sha384Abc.ok) {
      expect(sha384Abc.data.hexLower).toBe(
        'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
      );
      expect(sha384Abc.data.hexLower).toHaveLength(96);
    }

    const sha512Abc = await generateCryptoHash('abc', 'SHA-512');
    expect(sha512Abc.ok).toBe(true);
    if (sha512Abc.ok) {
      expect(sha512Abc.data.hexLower).toBe(
        'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
      );
      expect(sha512Abc.data.hexLower).toHaveLength(128);
    }
  });

  it('produces deterministic UTF-8 digests for Unicode strings', async () => {
    const res1 = await generateCryptoHash('café 🚀', 'SHA-256');
    const res2 = await generateCryptoHash('café 🚀', 'SHA-256');
    expect(res1.ok).toBe(true);
    expect(res2.ok).toBe(true);
    if (res1.ok && res2.ok) {
      expect(res1.data.hexLower).toBe(res2.data.hexLower);
      expect(res1.data.byteLength).toBe(32);
    }
  });
});
