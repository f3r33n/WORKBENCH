import { describe, expect, it } from 'vitest';
import {
  compareCsvTables,
  convertCsvToJson,
  convertJsonToCsv,
  parseCsvText,
  serializeCsvComparisonReport,
} from '../../../src/core/csv';

function mustParse(csv: string) {
  const res = parseCsvText(csv);
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.data;
}

describe('CSV conversions and comparison', () => {
  it('converts CSV to JSON keeping values as strings and disambiguating duplicate/missing headers', () => {
    const table = mustParse('id,,id\n00123,hello,99');
    const res = convertCsvToJson(table);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const parsed = JSON.parse(res.data.jsonText);
    expect(parsed).toEqual([
      {
        id: '00123',
        column_2: 'hello',
        id_2: '99',
      },
    ]);
    expect(res.data.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('converts JSON to CSV under explicit nested policies and rejects invalid inputs', () => {
    const nestedJson = JSON.stringify([
      { id: '007', profile: { name: 'Ada', city: 'London' }, tags: ['math', 'code'] },
    ]);

    const flattened = convertJsonToCsv(nestedJson, { nestedPolicy: 'flatten-dot' });
    expect(flattened.ok).toBe(true);
    if (flattened.ok) {
      expect(flattened.data.table.headers).toEqual(['id', 'profile.name', 'profile.city', 'tags']);
      expect(flattened.data.table.rows[0]).toEqual(['007', 'Ada', 'London', '["math","code"]']);
    }

    const stringified = convertJsonToCsv(nestedJson, { nestedPolicy: 'json-stringify' });
    expect(stringified.ok).toBe(true);
    if (stringified.ok) {
      expect(stringified.data.table.headers).toEqual(['id', 'profile', 'tags']);
      expect(stringified.data.table.rows[0]?.[1]).toBe('{"name":"Ada","city":"London"}');
    }

    const rejected = convertJsonToCsv(nestedJson, { nestedPolicy: 'reject-nested' });
    expect(rejected.ok).toBe(false);

    expect(convertJsonToCsv('{"not":"array"}').ok).toBe(false);
    expect(convertJsonToCsv('[]').ok).toBe(false);
    expect(convertJsonToCsv('{bad json').ok).toBe(false);
  });

  it('compares two CSVs by key column and reports added, removed, changed, and unchanged rows', () => {
    const left = mustParse('id,name,score\n001,Ada,95\n002,Bob,80\n003,Carol,70');
    const right = mustParse('id,name,score\n001,Ada,95\n002,Bob,88\n004,Dave,91');

    const diff = compareCsvTables(left, right, {
      leftKeyColumnIndex: 0,
      rightKeyColumnIndex: 0,
    });
    expect(diff.ok).toBe(true);
    if (!diff.ok) return;

    expect(diff.data.unchangedCount).toBe(1);
    expect(diff.data.changed.length).toBe(1);
    expect(diff.data.changed[0]?.matchKey).toBe('002');
    expect(diff.data.changed[0]?.cellDiffs).toEqual([
      { columnName: 'score', leftValue: '80', rightValue: '88' },
    ]);
    expect(diff.data.removed.map((r) => r.matchKey)).toEqual(['003']);
    expect(diff.data.added.map((r) => r.matchKey)).toEqual(['004']);

    const reportJson = serializeCsvComparisonReport(diff.data);
    const parsedReport = JSON.parse(reportJson) as typeof diff.data;
    expect(parsedReport.headers).toEqual(['id', 'name', 'score']);
    expect(parsedReport.addedColumns).toEqual([]);
    expect(parsedReport.removedColumns).toEqual([]);
    expect(parsedReport.unchangedCount).toBe(1);
    expect(parsedReport.changed[0]?.cellDiffs).toEqual([
      { columnName: 'score', leftValue: '80', rightValue: '88' },
    ]);
    expect(parsedReport.added.length).toBe(1);
    expect(parsedReport.removed.length).toBe(1);
    expect(Array.isArray(parsedReport.warnings)).toBe(true);
  });

  it('compares rows correctly when columns appear in a different order', () => {
    const left = mustParse('Name,Age\nAlice,21');
    const right = mustParse('Age,Name\n21,Alice');

    const result = compareCsvTables(left, right, {
      leftKeyColumnIndex: null,
      rightKeyColumnIndex: null,
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.changed).toHaveLength(0);
      expect(result.data.unchangedCount).toBe(1);
    }
  });

  it('handles large CSV inputs reliably', () => {
    const lines = ['id,name,value'];
    for (let i = 0; i < 5000; i += 1) {
      lines.push(`${String(i).padStart(5, '0')},Item ${i},${i % 50}`);
    }
    const big = mustParse(lines.join('\n'));
    expect(big.rows.length).toBe(5000);
    expect(big.rows[0]?.[0]).toBe('00000');

    const json = convertCsvToJson(big, { indent: 0 });
    expect(json.ok && json.data.recordCount).toBe(5000);
  });
});
