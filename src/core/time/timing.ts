
import type { OperationResult } from '../common/types';

// Timestamp-driven stopwatch and countdown calculation helpers.

export interface StopwatchState {
  accumulatedMs: number;
  runningSinceMs: number | null;
  laps: StopwatchLap[];
}

export interface StopwatchLap {
  lapNumber: number;
  totalElapsedMs: number;
  splitMs: number;
}

export interface CountdownState {
  durationMs: number;
  accumulatedRunMs: number;
  runningSinceMs: number | null;
}

export function getStopwatchElapsedMs(
  state: Pick<StopwatchState, 'accumulatedMs' | 'runningSinceMs'>,
  nowMs: number,
): number {
  if (state.runningSinceMs === null) {
    return Math.max(0, state.accumulatedMs);
  }

  return Math.max(
    0,
    state.accumulatedMs + Math.max(0, nowMs - state.runningSinceMs),
  );
}

export function startStopwatch(
  state: StopwatchState,
  nowMs: number,
): StopwatchState {
  if (state.runningSinceMs !== null) return state;

  return { ...state, runningSinceMs: nowMs };
}

export function pauseStopwatch(
  state: StopwatchState,
  nowMs: number,
): StopwatchState {
  if (state.runningSinceMs === null) return state;

  return {
    ...state,
    accumulatedMs: getStopwatchElapsedMs(state, nowMs),
    runningSinceMs: null,
  };
}

export function recordStopwatchLap(
  state: StopwatchState,
  nowMs: number,
): StopwatchState {
  const totalElapsedMs = getStopwatchElapsedMs(state, nowMs);
  const previousTotal =
    state.laps.length > 0 ? state.laps[0]!.totalElapsedMs : 0;

  const splitMs = Math.max(0, totalElapsedMs - previousTotal);

  const newLap: StopwatchLap = {
    lapNumber: state.laps.length + 1,
    totalElapsedMs,
    splitMs,
  };

  return {
    ...state,
    laps: [newLap, ...state.laps],
  };
}

export function resetStopwatch(): StopwatchState {
  return {
    accumulatedMs: 0,
    runningSinceMs: null,
    laps: [],
  };
}

export function parseCountdownDuration(
  hours: number,
  minutes: number,
  seconds: number,
): OperationResult<number> {
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds) ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds)
  ) {
    return {
      ok: false,
      error: 'Hours, minutes, and seconds must be valid whole numbers.',
    };
  }

  if (hours < 0 || minutes < 0 || seconds < 0) {
    return {
      ok: false,
      error: 'Duration values cannot be negative.',
    };
  }

  if (hours > 999 || minutes > 59 || seconds > 59) {
    return {
      ok: false,
      error: 'Enter hours (0–999), minutes (0–59), and seconds (0–59).',
    };
  }

  const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;

  if (!Number.isSafeInteger(totalMs)) {
    return {
      ok: false,
      error: 'The requested duration exceeds the supported range.',
    };
  }

  if (totalMs <= 0) {
    return {
      ok: false,
      error: 'Set a countdown duration greater than 0 seconds.',
    };
  }

  return { ok: true, data: totalMs };
}

export function getCountdownRemainingMs(
  state: CountdownState,
  nowMs: number,
): { remainingMs: number; completed: boolean } {
  const activeDelta =
    state.runningSinceMs !== null
      ? Math.max(0, nowMs - state.runningSinceMs)
      : 0;

  const elapsed = Math.max(0, state.accumulatedRunMs + activeDelta);
  const remainingMs = Math.max(0, state.durationMs - elapsed);

  return {
    remainingMs,
    completed: state.durationMs > 0 && remainingMs === 0,
  };
}

export function startOrResumeCountdown(
  state: CountdownState,
  nowMs: number,
): CountdownState {
  if (state.runningSinceMs !== null) return state;

  const { remainingMs } = getCountdownRemainingMs(state, nowMs);

  if (remainingMs <= 0) return state;

  return { ...state, runningSinceMs: nowMs };
}

export function pauseCountdown(
  state: CountdownState,
  nowMs: number,
): CountdownState {
  if (state.runningSinceMs === null) return state;

  const activeDelta = Math.max(0, nowMs - state.runningSinceMs);

  return {
    ...state,
    accumulatedRunMs: Math.min(
      state.durationMs,
      state.accumulatedRunMs + activeDelta,
    ),
    runningSinceMs: null,
  };
}

export function resetCountdown(durationMs: number): CountdownState {
  return {
    durationMs,
    accumulatedRunMs: 0,
    runningSinceMs: null,
  };
}

export function formatStopwatchDuration(ms: number): string {
  const safe = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;

  const centiseconds = Math.floor((safe % 1000) / 10);
  const totalSeconds = Math.floor(safe / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  const hh = hours > 0 ? `${String(hours).padStart(2, '0')}:` : '';

  return `${hh}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

export function formatStopwatchFullParts(ms: number): {
  hms: string;
  msPart: string;
} {
  const safe = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;

  const milliseconds = safe % 1000;
  const totalSeconds = Math.floor(safe / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  return {
    hms: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    msPart: String(milliseconds).padStart(3, '0'),
  };
}

export function findStopwatchLapExtremes(
  laps: readonly StopwatchLap[],
): {
  fastestLapNumber: number | null;
  slowestLapNumber: number | null;
} {
  if (laps.length < 2) {
    return { fastestLapNumber: null, slowestLapNumber: null };
  }

  let fastest = laps[0]!;
  let slowest = laps[0]!;

  for (const lap of laps) {
    if (lap.splitMs < fastest.splitMs) fastest = lap;
    if (lap.splitMs > slowest.splitMs) slowest = lap;
  }

  if (fastest.splitMs === slowest.splitMs) {
    return { fastestLapNumber: null, slowestLapNumber: null };
  }

  return {
    fastestLapNumber: fastest.lapNumber,
    slowestLapNumber: slowest.lapNumber,
  };
}

export function formatCountdownDuration(ms: number): string {
  // Round partial seconds up so the display never reaches zero prematurely.
  const safe = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  const totalSeconds = safe > 0 ? Math.ceil(safe / 1000) : 0;

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
