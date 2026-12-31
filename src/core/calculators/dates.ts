
import type { OperationResult } from '../common/types';

// Shared calendar logic for Age Calculator and Date Difference Calculator.

export interface ParsedYmdDate {
  year: number;
  month: number;
  day: number;
  utcMs: number;
  iso: string;
}

export interface CalendarSpan {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  weeks: number;
  remainingDaysAfterWeeks: number;
}

export interface AgeResult extends CalendarSpan {
  birthIso: string;
  referenceIso: string;
  isLeapYearBirth: boolean;
  daysUntilNextBirthday: number;
}

export interface DateDifferenceResult extends CalendarSpan {
  startIso: string;
  endIso: string;
  order: 'chronological' | 'reversed' | 'same-day';
}

const YMD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_REGEX = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/;
const MS_PER_DAY = 86_400_000;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return false;
  }

  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function getDaysInMonth(year: number, month: number): number {
  if (
    !Number.isInteger(year) ||
    year < MIN_YEAR ||
    year > MAX_YEAR ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    return 0;
  }

  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function formatYmdToDmy(ymd: string): string {
  if (typeof ymd !== 'string') {
    return '';
  }

  const match = YMD_REGEX.exec(ymd.trim());

  if (!match) {
    return ymd;
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}

function makeUtcDateMs(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.getTime();
}

export function todayLocalYmd(now: Date = new Date()): string {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    now = new Date();
  }

  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function todayLocalDmy(now: Date = new Date()): string {
  return formatYmdToDmy(todayLocalYmd(now));
}

function buildValidatedDate(
  year: number,
  month: number,
  day: number,
): OperationResult<ParsedYmdDate> {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return {
      ok: false,
      error: `Year must be between ${MIN_YEAR} and ${MAX_YEAR}.`,
    };
  }

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return {
      ok: false,
      error: `Invalid month (${month}). Enter a month from 01 to 12.`,
    };
  }

  const maxDay = getDaysInMonth(year, month);

  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    const leapNote =
      month === 2 && day === 29 && !isLeapYear(year)
        ? ` (${year} is not a leap year)`
        : '';

    return {
      ok: false,
      error: `Invalid day (${day}) for ${String(month).padStart(2, '0')}/${String(year).padStart(4, '0')}${leapNote}. Valid days: 1–${maxDay}.`,
    };
  }

  const utcMs = makeUtcDateMs(year, month, day);

  if (!Number.isFinite(utcMs)) {
    return {
      ok: false,
      error: 'The supplied date is outside the supported calendar range.',
    };
  }

  const iso =
    `${String(year).padStart(4, '0')}-` +
    `${String(month).padStart(2, '0')}-` +
    `${String(day).padStart(2, '0')}`;

  return {
    ok: true,
    data: { year, month, day, utcMs, iso },
  };
}

export function parseStrictYmdDate(
  raw: string,
): OperationResult<ParsedYmdDate> {
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: 'Enter a date in YYYY-MM-DD format.',
    };
  }

  const trimmed = raw.trim();

  if (!trimmed) {
    return {
      ok: false,
      error: 'Select or enter a date in YYYY-MM-DD format.',
    };
  }

  const match = YMD_REGEX.exec(trimmed);

  if (!match) {
    return {
      ok: false,
      error: 'Date must use YYYY-MM-DD format.',
    };
  }

  return buildValidatedDate(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  );
}

// Accepts DD/MM/YYYY, DD-MM-YYYY and YYYY-MM-DD.
export function parseFlexibleDateInput(
  raw: string,
): OperationResult<ParsedYmdDate> {
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: 'Enter a valid date.',
    };
  }

  const trimmed = raw.trim();

  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter a date as DD/MM/YYYY or pick from the calendar.',
    };
  }

  if (trimmed.length > 10) {
    return {
      ok: false,
      error: 'Date input is too long. Use DD/MM/YYYY format.',
    };
  }

  const dmyMatch = DMY_REGEX.exec(trimmed);

  if (dmyMatch) {
    return buildValidatedDate(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]),
      Number(dmyMatch[1]),
    );
  }

  const ymdMatch = YMD_REGEX.exec(trimmed);

  if (ymdMatch) {
    return buildValidatedDate(
      Number(ymdMatch[1]),
      Number(ymdMatch[2]),
      Number(ymdMatch[3]),
    );
  }

  return {
    ok: false,
    error:
      'Use DD/MM/YYYY format (for example 15/06/1998) or pick a date from the calendar.',
  };
}

// Compute calendar years, months and days from start <= end.
export function computeCalendarSpan(
  start: ParsedYmdDate,
  end: ParsedYmdDate,
  clampMonthEnd = true,
): CalendarSpan {
  const totalDays = Math.round((end.utcMs - start.utcMs) / MS_PER_DAY);
  const weeks = Math.floor(totalDays / 7);
  const remainingDaysAfterWeeks = totalDays % 7;

  if (clampMonthEnd) {
    let totalMonths =
      (end.year - start.year) * 12 + (end.month - start.month);

    const computeAnchorMs = (monthsOffset: number): number => {
      const zeroMonth = start.month - 1 + monthsOffset;
      const targetYear = start.year + Math.floor(zeroMonth / 12);
      const targetMonth = (zeroMonth % 12) + 1;
      const targetDay = Math.min(
        start.day,
        getDaysInMonth(targetYear, targetMonth),
      );

      return makeUtcDateMs(targetYear, targetMonth, targetDay);
    };

    let anchorMs = computeAnchorMs(totalMonths);

    while (totalMonths > 0 && anchorMs > end.utcMs) {
      totalMonths -= 1;
      anchorMs = computeAnchorMs(totalMonths);
    }

    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    const days = Math.round((end.utcMs - anchorMs) / MS_PER_DAY);

    return {
      years,
      months,
      days,
      totalDays,
      weeks,
      remainingDaysAfterWeeks,
    };
  }

  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;

  if (days < 0) {
    months -= 1;

    const previousMonth = end.month === 1 ? 12 : end.month - 1;
    const previousMonthYear =
      end.month === 1 ? end.year - 1 : end.year;

    days += getDaysInMonth(previousMonthYear, previousMonth);
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return {
    years,
    months,
    days,
    totalDays,
    weeks,
    remainingDaysAfterWeeks,
  };
}

function getBirthdayInYear(
  birth: ParsedYmdDate,
  year: number,
): ParsedYmdDate {
  // February 29 maps to February 28 in non-leap years.
  const day = Math.min(
    birth.day,
    getDaysInMonth(year, birth.month),
  );

  const result = buildValidatedDate(year, birth.month, day);

  if (!result.ok) {
    throw new RangeError('Birthday year is outside the supported range.');
  }

  return result.data;
}

export function calculateExactAge(
  birthDateInput: string,
  referenceDateInput: string = todayLocalYmd(),
): OperationResult<AgeResult> {
  const birthResult = parseFlexibleDateInput(birthDateInput);

  if (!birthResult.ok) {
    return {
      ok: false,
      error: `Birth date: ${birthResult.error}`,
    };
  }

  const referenceResult = parseFlexibleDateInput(referenceDateInput);

  if (!referenceResult.ok) {
    return {
      ok: false,
      error: `Reference date: ${referenceResult.error}`,
    };
  }

  const birth = birthResult.data;
  const reference = referenceResult.data;

  if (birth.utcMs > reference.utcMs) {
    return {
      ok: false,
      error: 'Birth date cannot be in the future relative to the reference date.',
    };
  }

  const totalSpan = computeCalendarSpan(birth, reference, false);

  let years = reference.year - birth.year;
  let anniversary = getBirthdayInYear(birth, reference.year);

  if (anniversary.utcMs > reference.utcMs) {
    years -= 1;
    anniversary = getBirthdayInYear(birth, birth.year + years);
  }

  const remainder = computeCalendarSpan(anniversary, reference, false);

  let nextBirthdayYear = reference.year;
  let nextBirthday = getBirthdayInYear(birth, nextBirthdayYear);

  if (nextBirthday.utcMs <= reference.utcMs) {
    nextBirthdayYear += 1;

    if (nextBirthdayYear > MAX_YEAR) {
      return {
        ok: false,
        error: 'The next birthday is outside the supported calendar range.',
      };
    }

    nextBirthday = getBirthdayInYear(birth, nextBirthdayYear);
  }

  const daysUntilNextBirthday = Math.round(
    (nextBirthday.utcMs - reference.utcMs) / MS_PER_DAY,
  );

  return {
    ok: true,
    data: {
      years,
      months: remainder.months,
      days: remainder.days,
      totalDays: totalSpan.totalDays,
      weeks: totalSpan.weeks,
      remainingDaysAfterWeeks: totalSpan.remainingDaysAfterWeeks,
      birthIso: birth.iso,
      referenceIso: reference.iso,
      isLeapYearBirth:
         isLeapYear(birth.year),
      daysUntilNextBirthday,
    },
  };
}

export function calculateDateDifference(
  startDateInput: string,
  endDateInput: string,
): OperationResult<DateDifferenceResult> {
  const startResult = parseFlexibleDateInput(startDateInput);

  if (!startResult.ok) {
    return {
      ok: false,
      error: `Start date: ${startResult.error}`,
    };
  }

  const endResult = parseFlexibleDateInput(endDateInput);

  if (!endResult.ok) {
    return {
      ok: false,
      error: `End date: ${endResult.error}`,
    };
  }

  const rawStart = startResult.data;
  const rawEnd = endResult.data;

  if (rawStart.utcMs === rawEnd.utcMs) {
    return {
      ok: true,
      data: {
        years: 0,
        months: 0,
        days: 0,
        totalDays: 0,
        weeks: 0,
        remainingDaysAfterWeeks: 0,
        startIso: rawStart.iso,
        endIso: rawEnd.iso,
        order: 'same-day',
      },
    };
  }

  const isReversed = rawStart.utcMs > rawEnd.utcMs;
  const earlier = isReversed ? rawEnd : rawStart;
  const later = isReversed ? rawStart : rawEnd;

  const span = computeCalendarSpan(earlier, later);

  return {
    ok: true,
    data: {
      ...span,
      startIso: earlier.iso,
      endIso: later.iso,
      order: isReversed ? 'reversed' : 'chronological',
    },
  };
}
