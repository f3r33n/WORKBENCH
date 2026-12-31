
import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Clock3,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Timer,
  TrendingUp,
  Zap,
} from 'lucide-react';

import {
  findStopwatchLapExtremes,
  formatStopwatchDuration,
  formatStopwatchFullParts,
  getStopwatchElapsedMs,
  pauseStopwatch,
  recordStopwatchLap,
  resetStopwatch,
  startStopwatch,
  type StopwatchState,
} from '../../../core/time';

// Time Tool 1: Drift-Free Timestamp-Based Stopwatch With Lap Splits

export function StopwatchTool() {
  const [swState, setSwState] = useState<StopwatchState>(() =>
    resetStopwatch(),
  );

  const [nowMs, setNowMs] = useState<number>(() => performance.now());
  const isRunning = swState.runningSinceMs !== null;

  useEffect(() => {
    if (!isRunning) return undefined;

    const updateNow = () => setNowMs(performance.now());

    const intervalId = window.setInterval(updateNow, 50);

    document.addEventListener('visibilitychange', updateNow);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateNow);
    };
  }, [isRunning]);

  const elapsedMs = getStopwatchElapsedMs(swState, nowMs);

  const { hms, msPart } = formatStopwatchFullParts(elapsedMs);

  const {
    fastestLapNumber,
    slowestLapNumber,
  } = findStopwatchLapExtremes(swState.laps);

  const hasElapsed = elapsedMs > 0;
  const hasLaps = swState.laps.length > 0;


  const fastestLap = swState.laps.find(
    (lap) => lap.lapNumber === fastestLapNumber,
  );

  const slowestLap = swState.laps.find(
    (lap) => lap.lapNumber === slowestLapNumber,
  );

  const averageLapMs = hasLaps
    ? swState.laps.reduce((total, lap) => total + lap.splitMs, 0) /
      swState.laps.length
    : 0;

  const latestLap = swState.laps[0];

  // Visual dial: one complete revolution per minute.
  const dialProgress = (elapsedMs % 60000) / 60000;
  const dialAngle = dialProgress * 360;

  const handleStartResume = () => {
  const t = performance.now();

  setNowMs(t);
  setSwState((prev) => startStopwatch(prev, t));
};

const handlePause = () => {
  const t = performance.now();

  setNowMs(t);
  setSwState((prev) => pauseStopwatch(prev, t));
};

const handleLap = () => {
  if (!isRunning) return;

  const t = performance.now();

  setNowMs(t);
  setSwState((prev) => recordStopwatchLap(prev, t));
};

const handleReset = () => {
  setNowMs(performance.now());
  setSwState(resetStopwatch());
};

  const statusLabel = isRunning
    ? 'Running'
    : hasElapsed
      ? 'Paused'
      : 'Ready';

  const statusColor = isRunning
    ? 'bg-emerald-400'
    : hasElapsed
      ? 'bg-amber-400'
      : 'bg-slate-500';

  const dialTicks = useMemo(
    () => Array.from({ length: 60 }, (_, index) => index),
    [],
  );

  return (
    <div className="space-y-4">
      {/* Stopwatch Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Timer className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              Stopwatch
            </h2>

            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Track elapsed time, record laps and compare performance.
            </p>
          </div>
        </div>

        <div
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${
            isRunning
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400'
              : hasElapsed
                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusColor} ${isRunning ? 'animate-pulse' : ''}`} />
          {statusLabel}
        </div>
      </div>

      {/* Main Stopwatch Display */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          {/* Circular Dial */}
          <div className="relative flex h-40 w-40 items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label="Decorative circular stopwatch dial showing progress through the current minute"
            >
              {/* Background ring */}
              <circle
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-slate-800"
              />

              {/* Progress ring */}
              <circle
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={String(2 * Math.PI * 49)}
                strokeDashoffset={String(
                  2 * Math.PI * 49 * (1 - dialProgress),
                )}
                transform="rotate(-90 60 60)"
                className="text-emerald-400 transition-[stroke-dashoffset] duration-100"
              />

              {/* Dial ticks */}
              {dialTicks.map((tick) => {
                const angle = (tick * Math.PI) / 30;
                const major = tick % 5 === 0;

                const x1 = 60 + Math.sin(angle) * 39;
                const y1 = 60 - Math.cos(angle) * 39;
                const x2 = 60 + Math.sin(angle) * (major ? 44 : 42);
                const y2 = 60 - Math.cos(angle) * (major ? 44 : 42);

                return (
                  <line
                    key={tick}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={major ? '#a7f3d0' : '#475569'}
                    strokeWidth={major ? 1.8 : 0.8}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Stopwatch hand */}
              <line
                x1="60"
                y1="60"
                x2="60"
                y2="23"
                stroke="#34d399"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{
                  transform: `rotate(${dialAngle}deg)`,
                  transformOrigin: '60px 60px',
                  transition: 'transform 100ms linear',
                }}
              />

              {/* Center pin */}
              <circle
                cx="60"
                cy="60"
                r="4"
                fill="#34d399"
              />

              <circle
                cx="60"
                cy="60"
                r="1.5"
                fill="#064e3b"
              />
            </svg>

            <div className="relative mt-1 flex flex-col items-center">
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Elapsed
              </span>

              <span className="mt-1 text-xs font-extrabold tracking-widest text-emerald-700 dark:text-emerald-300">
                {isRunning ? 'ACTIVE' : hasElapsed ? 'HOLD' : '00'}
              </span>
            </div>
          </div>

          {/* Digital Timer */}
          <div className="w-full space-y-2 text-center">
            <div
              className="flex flex-wrap items-baseline justify-center gap-1 font-mono tabular-nums text-slate-900 dark:text-white"
              aria-live="off"
            >
              <span className="text-4xl font-black tracking-tight min-[400px]:text-5xl">
                {hms}
              </span>

              <span className="rounded-lg bg-emerald-50 px-2 py-1 text-xl font-extrabold text-emerald-700 dark:bg-slate-800 dark:text-emerald-300 min-[400px]:text-2xl">
                .{msPart}
              </span>
            </div>

            <p className="text-[10px] font-semibold tracking-wider text-slate-500">
              HOURS : MINUTES : SECONDS . MILLISECONDS
            </p>
          </div>

          {/* Controls */}
          <div className="grid w-full grid-cols-3 gap-2 pt-1">
            {isRunning ? (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-2 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600"
              >
                <Pause className="h-4 w-4" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartResume}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Play className="h-4 w-4" />
                {hasElapsed ? 'Resume' : 'Start'}
              </button>
            )}

            <button
              type="button"
              disabled={!isRunning}
              onClick={handleLap}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-2 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
            >
              <Flag className="h-4 w-4" />
              Lap
            </button>

            <button
              type="button"
              disabled={!hasElapsed && !hasLaps && !isRunning}
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-2 py-3 text-xs font-bold text-slate-300 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Stopwatch Statistics */}
      <section className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <Clock3 className="h-3.5 w-3.5" />
            Elapsed Time
          </div>

          <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {formatStopwatchDuration(elapsedMs)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <Flag className="h-3.5 w-3.5" />
            Recorded Laps
          </div>

          <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {swState.laps.length}
          </div>
        </div>

        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 min-[420px]:col-span-1">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-3.5 w-3.5" />
            Average Lap
          </div>

          <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {hasLaps ? formatStopwatchDuration(averageLapMs) : '--'}
          </div>
        </div>
      </section>

      {/* Lap Highlights */}
      {hasLaps && (
        <section className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300">
              <Award className="h-3.5 w-3.5" />
              Fastest Lap
            </div>

            {fastestLap && (
              <>
                <div className="font-mono text-lg font-black text-emerald-950 dark:text-emerald-100">
                  {formatStopwatchDuration(fastestLap.splitMs)}
                </div>

                <p className="mt-0.5 text-[10px] text-emerald-700 dark:text-emerald-400">
                  Lap #{fastestLap.lapNumber}
                </p>
              </>
            )}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              Slowest Lap
            </div>

            {slowestLap && (
              <>
                <div className="font-mono text-lg font-black text-amber-950 dark:text-amber-100">
                  {formatStopwatchDuration(slowestLap.splitMs)}
                </div>

                <p className="mt-0.5 text-[10px] text-amber-700 dark:text-amber-400">
                  Lap #{slowestLap.lapNumber}
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {/* Lap History */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />

            <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Lap History
            </h3>

            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {swState.laps.length}
            </span>
          </div>

          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
            Newest first
          </span>
        </div>

        {!hasLaps ? (
          <div className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Flag className="h-4 w-4" />
            </div>

            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              No laps recorded yet
            </p>

            <p className="mx-auto max-w-xs text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Start the stopwatch and press Lap to record individual splits.
              Your fastest and slowest laps will appear here.
            </p>
          </div>
        ) : (
          <div className="max-h-80 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Lap</th>
                  <th className="px-3 py-2.5">Split Time</th>
                  <th className="px-3 py-2.5 text-right">
                    Total Time
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {swState.laps.map((lap) => {
                  const isFastest =
                    lap.lapNumber === fastestLapNumber;

                  const isSlowest =
                    lap.lapNumber === slowestLapNumber;

                  return (
                    <tr
                      key={lap.lapNumber}
                      className={
                        isFastest
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                          : isSlowest
                            ? 'bg-amber-50/80 dark:bg-amber-950/30'
                            : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-slate-800 dark:text-slate-200">
                            #{lap.lapNumber}
                          </span>

                          {isFastest && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                              <Award className="h-2.5 w-2.5" />
                              Fastest
                            </span>
                          )}

                          {isSlowest && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                              Slowest
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {formatStopwatchDuration(lap.splitMs)}
                      </td>

                      <td className="px-3 py-3 text-right font-mono font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatStopwatchDuration(lap.totalElapsedMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {hasLaps && latestLap && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Most recent: Lap #{latestLap.lapNumber}
            </span>

            <span className="font-mono text-xs font-extrabold text-slate-800 dark:text-slate-200">
              {formatStopwatchDuration(latestLap.splitMs)}
            </span>
          </div>
        )}
      </section>

      {/* Timing information */}
      <p className="text-center text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
        Timestamp-based timing for accurate elapsed duration. Display refreshes
        while running; recorded times are calculated from timestamps rather
        than counting interval ticks.
      </p>
    </div>
  );
}
