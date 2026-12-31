import { describe, expect, it } from 'vitest';
import {
  findStopwatchLapExtremes,
  formatCountdownDuration,
  formatStopwatchDuration,
  formatStopwatchFullParts,
  getCountdownRemainingMs,
  getStopwatchElapsedMs,
  parseCountdownDuration,
  pauseCountdown,
  pauseStopwatch,
  recordStopwatchLap,
  resetCountdown,
  resetStopwatch,
  startOrResumeCountdown,
  startStopwatch,
} from '../../../src/core/time';

describe('Timestamp-Based Stopwatch Engine', () => {
  it('tracks start, pause, resume, lap splits, and reset without interval drift', () => {
    let sw = resetStopwatch();
    expect(getStopwatchElapsedMs(sw, 1000)).toBe(0);

    sw = startStopwatch(sw, 10_000);
    expect(getStopwatchElapsedMs(sw, 12_500)).toBe(2500);

    // Record Lap 1 at 2.5s elapsed
    sw = recordStopwatchLap(sw, 12_500);
    expect(sw.laps[0]).toEqual({
      lapNumber: 1,
      totalElapsedMs: 2500,
      splitMs: 2500,
    });

    // Pause at 4.0s elapsed (now = 14000)
    sw = pauseStopwatch(sw, 14_000);
    expect(getStopwatchElapsedMs(sw, 99_000)).toBe(4000);

    // Resume at t = 20000, run 1.5s more (now = 21500 -> total 5.5s)
    sw = startStopwatch(sw, 20_000);
    sw = recordStopwatchLap(sw, 21_500);
    expect(sw.laps[0]).toEqual({
      lapNumber: 2,
      totalElapsedMs: 5500,
      splitMs: 3000,
    });
    expect(formatStopwatchDuration(5550)).toBe('00:05.55');

    sw = resetStopwatch();
    expect(sw.accumulatedMs).toBe(0);
    expect(sw.laps).toEqual([]);
  });
});

describe('Timestamp-Based Countdown Timer Engine', () => {
  it('validates inputs and manages start, pause, resume, reset, and completion', () => {
    expect(parseCountdownDuration(-1, 0, 10).ok).toBe(false);
    expect(parseCountdownDuration(0, 0, 0).ok).toBe(false);
    expect(parseCountdownDuration(0, 75, 0).ok).toBe(false);
    expect(parseCountdownDuration(0, 1.5, 0).ok).toBe(false);

    const parsed = parseCountdownDuration(0, 1, 30);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data).toBe(90_000);

    let cd = resetCountdown(parsed.data);
    cd = startOrResumeCountdown(cd, 1000);
    expect(getCountdownRemainingMs(cd, 31_000)).toEqual({
      remainingMs: 60_000,
      completed: false,
    });
    expect(formatCountdownDuration(60_000)).toBe('00:01:00');

    cd = pauseCountdown(cd, 31_000);
    // Elapsed pauses accurately even much later
    expect(getCountdownRemainingMs(cd, 500_000).remainingMs).toBe(60_000);

    cd = startOrResumeCountdown(cd, 500_000);
    expect(getCountdownRemainingMs(cd, 560_000)).toEqual({
      remainingMs: 0,
      completed: true,
    });

    cd = resetCountdown(parsed.data);
    expect(getCountdownRemainingMs(cd, 600_000)).toEqual({
      remainingMs: 90_000,
      completed: false,
    });
  });

  it('formats full stopwatch HH:MM:SS + ms parts and detects fastest/slowest lap splits', () => {
    expect(formatStopwatchFullParts(3_661_045)).toEqual({
      hms: '01:01:01',
      msPart: '045',
    });

    // Fewer than 2 laps -> no highlights
    expect(
      findStopwatchLapExtremes([{ lapNumber: 1, totalElapsedMs: 1000, splitMs: 1000 }]),
    ).toEqual({ fastestLapNumber: null, slowestLapNumber: null });

    // Equal splits -> no fastest/slowest highlight
    expect(
      findStopwatchLapExtremes([
        { lapNumber: 1, totalElapsedMs: 1000, splitMs: 1000 },
        { lapNumber: 2, totalElapsedMs: 2000, splitMs: 1000 },
      ]),
    ).toEqual({ fastestLapNumber: null, slowestLapNumber: null });

    // Distinct splits -> fastest & slowest highlighted
    expect(
      findStopwatchLapExtremes([
        { lapNumber: 1, totalElapsedMs: 2500, splitMs: 2500 },
        { lapNumber: 2, totalElapsedMs: 3900, splitMs: 1400 },
        { lapNumber: 3, totalElapsedMs: 8000, splitMs: 4100 },
      ]),
    ).toEqual({ fastestLapNumber: 2, slowestLapNumber: 3 });
  });

it('rejects non-finite and out-of-range countdown inputs', () => {
  expect(parseCountdownDuration(NaN, 0, 0).ok).toBe(false);
  expect(parseCountdownDuration(Infinity, 0, 0).ok).toBe(false);
  expect(parseCountdownDuration(0, NaN, 0).ok).toBe(false);
  expect(parseCountdownDuration(0, 0, Infinity).ok).toBe(false);

  expect(parseCountdownDuration(1000, 0, 0).ok).toBe(false);
  expect(parseCountdownDuration(0, 60, 0).ok).toBe(false);
  expect(parseCountdownDuration(0, 0, 60).ok).toBe(false);

  const maximum = parseCountdownDuration(999, 59, 59);

  expect(maximum.ok).toBe(true);

  if (maximum.ok) {
    expect(maximum.data).toBe(3_599_999_000);
  }
});

it('handles invalid duration values safely when formatting', () => {
  expect(formatCountdownDuration(NaN)).toBe('00:00:00');
  expect(formatCountdownDuration(Infinity)).toBe('00:00:00');

  expect(formatStopwatchDuration(NaN)).toBe('00:00.00');
  expect(formatStopwatchDuration(Infinity)).toBe('00:00.00');

  expect(formatStopwatchFullParts(NaN)).toEqual({
    hms: '00:00:00',
    msPart: '000',
  });
});

});
