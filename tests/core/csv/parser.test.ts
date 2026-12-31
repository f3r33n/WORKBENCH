import { describe, expect, it } from 'vitest';
import {
  detectCsvDelimiter,
  parseCsvText,
  sanitizeFormulaCell,
  scanFormulaInjection,
  serializeCsv,
} from '../../../src/core/csv';

describe('CSV parser and delimiter detection', () => {
  it('preserves leading zeros, quoted commas, embedded newlines, and escaped quotes', () => {
    const csv = [
      'id,name,notes',
      '"00123","Doe, Jane","Line 1\n""Quoted"" Line 2"',
      '"00007","Smith, Bob","Simple"',
    ].join('\n');

    const result = parseCsvText(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.headers).toEqual(['id', 'name', 'notes']);
    expect(result.data.rows).toEqual([
      ['00123', 'Doe, Jane', 'Line 1\n"Quoted" Line 2'],
      ['00007', 'Smith, Bob', 'Simple'],
    ]);
  });

  it('strips UTF-8 BOM safely and records metadata without corrupting the first header', () => {
    const csv = '\uFEFFid,amount\n001,100\n';
    const result = parseCsvText(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.headers).toEqual(['id', 'amount']);
    expect(result.data.meta.hadBom).toBe(true);
    // Single trailing newline should not produce a phantom blank row
    expect(result.data.rows).toEqual([['001', '100']]);
  });

  it('detects semicolon, tab, and pipe delimiters accurately', () => {
    const semi = 'a;b;c\n1;2;3\n4;5;6';
    const tab = 'a\tb\tc\n1\t2\t3';
    const pipe = 'a|b|c\n1|2|3';

    const semiRes = detectCsvDelimiter(semi);
    const tabRes = detectCsvDelimiter(tab);
    const pipeRes = detectCsvDelimiter(pipe);

    expect(semiRes.ok && semiRes.data.detectedDelimiter).toBe(';');
    expect(tabRes.ok && tabRes.data.detectedDelimiter).toBe('\t');
    expect(pipeRes.ok && pipeRes.data.detectedDelimiter).toBe('|');
  });

  it('allows overriding the detected delimiter', () => {
    const raw = 'a;b,c\n1;2,3';
    const res = detectCsvDelimiter(raw, ';');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.detectedDelimiter).toBe(';');
    expect(res.data.previewTable.headers).toEqual(['a', 'b,c']);
  });

  it('flags duplicate headers, missing headers, and inconsistent column counts without dropping cells', () => {
    const csv = 'id,,id\n1,a,2\n3,b,4,extra';
    const result = parseCsvText(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.meta.duplicateHeaders).toEqual(['id']);
    expect(result.data.meta.missingHeaderIndices).toEqual([1]);
    expect(result.data.meta.inconsistentRowIndices).toEqual([2]);
    expect(result.data.rows[1]).toEqual(['3', 'b', '4', 'extra']);
  });

  it('rejects empty inputs and malformed unclosed quotes clearly', () => {
    expect(parseCsvText('').ok).toBe(false);
    expect(parseCsvText('   \n  ').ok).toBe(false);

    const malformed = parseCsvText('id,name\n1,"unclosed quote');
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.error).toContain('Malformed CSV');
    }
  });

  it('detects potential formula injection without silently modifying exported values unless opted in', () => {
    const parsed = parseCsvText('user,formula\nalice,=CMD()\nbob,+1+1\ncarol,0042');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const findings = scanFormulaInjection(parsed.data);
    expect(findings.length).toBe(2);
    expect(findings.map((f) => f.value)).toEqual(['=CMD()', '+1+1']);

    const rawExport = serializeCsv(parsed.data);
    expect(rawExport).toContain('=CMD()');
    expect(rawExport).not.toContain("'=CMD()");

    const sanitizedExport = serializeCsv(parsed.data, { sanitizeFormulas: true });
    expect(sanitizedExport).toContain("'=CMD()");
    expect(sanitizedExport).toContain("'+1+1");
    expect(sanitizeFormulaCell('0042')).toBe('0042');
  });
});
