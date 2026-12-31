import type { OperationResult } from '../common/types';

// Quick Utility 4: Unix Timestamp <-> Readable Date Converter

export type TimestampUnit = 'seconds' | 'milliseconds';
export type NaiveDateTimezone = 'local' | 'utc';

export interface TimestampConversionResult {
  unixSeconds: number;
  unixMilliseconds: number;
  iso8601Utc: string;
  utcReadable: string;
  localReadable: string;
  unitWarning: string | null;
}

// JavaScript Date valid range is +-8,640,000,000,000,000 ms
const MAX_DATE_MS = 8.64e15;

function normalizeZero(n: number): number {
  return n === 0 ? 0 : n;
}

function buildConversionOutput(
  epochMs: number,
  unitWarning: string | null = null,
): OperationResult<TimestampConversionResult> {
  if (!Number.isFinite(epochMs) || Math.abs(epochMs) > MAX_DATE_MS) {
    return {
      ok: false,
      error: 'Timestamp falls outside the valid JavaScript Date range (±8.64e15 ms).',
    };
  }

  const date = new Date(epochMs);
  if (Number.isNaN(date.getTime())) {
    return {
      ok: false,
      error: 'Unable to construct a valid Date from the provided value.',
    };
  }

  return {
    ok: true,
    data: {
      unixSeconds: normalizeZero(Math.trunc(epochMs / 1000)),
      unixMilliseconds: normalizeZero(Math.trunc(epochMs)),
      iso8601Utc: date.toISOString(),
      utcReadable: date.toUTCString(),
      localReadable: date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'short',
      }),
      unitWarning,
    },
  };
}

export function convertUnixTimestampToDate(
  rawInput: string,
  unit: TimestampUnit,
): OperationResult<TimestampConversionResult> {
  const trimmed = rawInput.trim();
  if (trimmed === '') {
    return {
      ok: false,
      error: 'Enter a numeric Unix timestamp to convert.',
    };
  }

  if (!/^[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid timestamp format. Enter an integer or decimal numeric timestamp (negative values allowed for pre-1970 dates).',
    };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    return {
      ok: false,
      error: 'Timestamp is not a finite number.',
    };
  }

  const absVal = Math.abs(numeric);
  let unitWarning: string | null = null;
  if (unit === 'seconds' && absVal >= 1e11) {
    unitWarning =
      'Interpreted as seconds per your selection, though this magnitude (11+ digits) often indicates milliseconds.';
  } else if (unit === 'milliseconds' && absVal > 0 && absVal < 1e11) {
    unitWarning =
      'Interpreted as milliseconds per your selection (dates near 1970). If you meant a modern Unix seconds value, switch unit to Seconds.';
  }

  const epochMs = unit === 'seconds' ? numeric * 1000 : numeric;
  return buildConversionOutput(epochMs, unitWarning);
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const NAIVE_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

export function convertDateStringToTimestamp(
  rawDateInput: string,
  naiveTimezone: NaiveDateTimezone = 'utc',
): OperationResult<TimestampConversionResult> {
  const trimmed = rawDateInput.trim();
  if (trimmed === '') {
    return {
      ok: false,
      error: 'Enter a date or ISO 8601 string (e.g. 2026-12-09T12:00:00Z) to convert.',
    };
  }

  // Reject bare numeric strings so V8 Date.parse doesn't silently coerce e.g. "10" to Oct 2001
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Input looks like a numeric Unix timestamp rather than a date string. Use Timestamp → Date mode for numeric timestamps.',
    };
  }

  // Handle explicit timezone-naive YYYY-MM-DD cleanly per user-selected timezone
  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return { ok: false, error: 'Calendar month or day is out of range.' };
    }
    const check = new Date(0);
    if (naiveTimezone === 'utc') {
      check.setUTCFullYear(year, month - 1, day);
      check.setUTCHours(0, 0, 0, 0);
    } else {
      check.setFullYear(year, month - 1, day);
      check.setHours(0, 0, 0, 0);
    }

    const checkYear = naiveTimezone === 'utc' ? check.getUTCFullYear() : check.getFullYear();
    const checkMonth = naiveTimezone === 'utc' ? check.getUTCMonth() + 1 : check.getMonth() + 1;
    const checkDay = naiveTimezone === 'utc' ? check.getUTCDate() : check.getDate();
    if (checkYear !== year || checkMonth !== month || checkDay !== day) {
      return { ok: false, error: 'Invalid calendar date (for example Feb 30).' };
    }

    return buildConversionOutput(check.getTime());
  }

  // Handle YYYY-MM-DD[T ]HH:mm[:ss[.sss]] without explicit offset using chosen timezone
  const naiveDtMatch = NAIVE_DATETIME_REGEX.exec(trimmed);
  if (naiveDtMatch) {
    const year = Number(naiveDtMatch[1]);
    const month = Number(naiveDtMatch[2]);
    const day = Number(naiveDtMatch[3]);
    const hour = Number(naiveDtMatch[4]);
    const min = Number(naiveDtMatch[5]);
    const sec = naiveDtMatch[6] ? Number(naiveDtMatch[6]) : 0;
    const msPart = naiveDtMatch[7] ? Number(naiveDtMatch[7].padEnd(3, '0')) : 0;

    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || min > 59 || sec > 59) {
      return { ok: false, error: 'Date or time component is out of range.' };
    }

    const check = new Date(0);
    if (naiveTimezone === 'utc') {
      check.setUTCFullYear(year, month - 1, day);
      check.setUTCHours(hour, min, sec, msPart);
    } else {
      check.setFullYear(year, month - 1, day);
      check.setHours(hour, min, sec, msPart);
    }

    const checkYear = naiveTimezone === 'utc' ? check.getUTCFullYear() : check.getFullYear();
    const checkMonth = naiveTimezone === 'utc' ? check.getUTCMonth() + 1 : check.getMonth() + 1;
    const checkDay = naiveTimezone === 'utc' ? check.getUTCDate() : check.getDate();
    if (checkYear !== year || checkMonth !== month || checkDay !== day) {
      return { ok: false, error: 'Invalid calendar date.' };
    }

    return buildConversionOutput(check.getTime());
  }
    // Reject impossible calendar dates in ISO datetime strings before Date.parse,
  // which can normalize some invalid dates instead of rejecting them.
  const isoDatePrefix = /^(\d{4})-(\d{2})-(\d{2})[T ]/.exec(trimmed);

  if (isoDatePrefix) {
    const year = Number(isoDatePrefix[1]);
    const month = Number(isoDatePrefix[2]);
    const day = Number(isoDatePrefix[3]);

    const check = new Date(0);
    check.setUTCFullYear(year, month - 1, day);
    check.setUTCHours(0, 0, 0, 0);

    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day
    ) {
      return {
        ok: false,
        error: 'Invalid calendar date.',
      };
    }
  }
  // Full ISO 8601 strings with explicit Z / ±HH:MM offsets or RFC date strings
  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) {
    return {
      ok: false,
      error: 'Could not parse date string. Try ISO 8601 format such as 2026-12-09T14:30:00Z or 2026-12-09 14:30:00.',
    };
  }

  return buildConversionOutput(parsedMs);
}

export function getCurrentTimestampResult(
  nowMs: number = Date.now(),
): TimestampConversionResult {
  const res = buildConversionOutput(nowMs);
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.data;
}
