
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock3,
  Hourglass,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Zap,
} from 'lucide-react';

import {
  formatCountdownDuration,
  getCountdownRemainingMs,
  parseCountdownDuration,
  pauseCountdown,
  resetCountdown,
  startOrResumeCountdown,
  type CountdownState,
} from '../../../core/time';

import { AlertBanner } from '../../../components/tool-shell/AlertBanner';

// Local completion chime using Web Audio API.
function playLocalCompletionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;

    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = now + idx * 0.16;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.47);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(startAt + 0.5);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Audio may be unavailable or blocked by the browser.
  }
}

const PRESETS = [
  { label: '1 min', h: 0, m: 1, s: 0 },
  { label: '5 min', h: 0, m: 5, s: 0 },
  { label: '10 min', h: 0, m: 10, s: 0 },
  { label: '15 min', h: 0, m: 15, s: 0 },
  { label: '25 min', h: 0, m: 25, s: 0 },
  { label: '30 min', h: 0, m: 30, s: 0 },
  { label: '45 min', h: 0, m: 45, s: 0 },
  { label: '1 hour', h: 1, m: 0, s: 0 },
] as const;

const CIRCLE_RADIUS = 88;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export function CountdownTimerTool() {
  const [hoursInput, setHoursInput] = useState('0');
  const [minutesInput, setMinutesInput] = useState('5');
  const [secondsInput, setSecondsInput] = useState('0');

  const [cdState, setCdState] = useState<CountdownState>(() =>
    resetCountdown(5 * 60 * 1000),
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const soundEnabledRef = useRef(soundEnabled);
  const chimedForRunRef = useRef(false);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const isRunning = cdState.runningSinceMs !== null;

  useEffect(() => {
    if (!isRunning) return undefined;

    const tick = () => {
      const currentTime = Date.now();

      // Only trigger a React render when the displayed second changes.
      setNowMs((previousTime) =>
        Math.floor(previousTime / 1000) ===
        Math.floor(currentTime / 1000)
          ? previousTime
          : currentTime,
      );

      // Continue checking completion every 100ms.
      // This keeps completion detection responsive without requiring
      // a React render on every timer tick.
      const check = getCountdownRemainingMs(cdState, currentTime);

      if (check.completed) {
        setCdState((prev) => ({
          ...prev,
          accumulatedRunMs: prev.durationMs,
          runningSinceMs: null,
        }));

        if (soundEnabledRef.current && !chimedForRunRef.current) {
          chimedForRunRef.current = true;
          playLocalCompletionChime();
        }
      }
    };

    const intervalId = window.setInterval(tick, 100);
    document.addEventListener('visibilitychange', tick);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [cdState, isRunning]);

  const { remainingMs, completed } = getCountdownRemainingMs(
    cdState,
    nowMs,
  );

  const hasStarted =
    cdState.accumulatedRunMs > 0 || isRunning;

  const totalDurationMs = Math.max(1, cdState.durationMs);
  const safeRemainingMs = Math.max(0, remainingMs);
  const elapsedMs = Math.max(0, totalDurationMs - safeRemainingMs);

  const progressPercent = completed
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          Math.round((elapsedMs / totalDurationMs) * 100),
        ),
      );

  const remainingPercent = 100 - progressPercent;

  const ringOffset =
    CIRCLE_CIRCUMFERENCE -
    (progressPercent / 100) * CIRCLE_CIRCUMFERENCE;

  const applyDurationFromInputs = (
    hRaw = hoursInput,
    mRaw = minutesInput,
    sRaw = secondsInput,
  ): number | null => {
    if (
      hRaw.trim() === '' ||
      mRaw.trim() === '' ||
      sRaw.trim() === ''
    ) {
      setErrorMessage('Enter numeric hours, minutes, and seconds.');
      return null;
    }

    const parsed = parseCountdownDuration(
      Number(hRaw),
      Number(mRaw),
      Number(sRaw),
    );

    if (!parsed.ok) {
      setErrorMessage(parsed.error);
      return null;
    }

    setErrorMessage(null);
    return parsed.data;
  };

  const handleStartOrResume = () => {
    const currentTime = Date.now();
    setNowMs(currentTime);

    const duration = applyDurationFromInputs();
    if (duration === null) return;

    // Start fresh if this is a new timer, a completed timer,
    // or the user changed the duration while paused.
    if (
      !hasStarted ||
      completed ||
      duration !== cdState.durationMs
    ) {
      chimedForRunRef.current = false;

      setCdState(
        startOrResumeCountdown(
          resetCountdown(duration),
          currentTime,
        ),
      );

      return;
    }

    setCdState((prev) =>
      startOrResumeCountdown(prev, currentTime),
    );
  };

  const handlePause = () => {
    const currentTime = Date.now();
    setNowMs(currentTime);

    setCdState((prev) =>
      pauseCountdown(prev, currentTime),
    );
  };

  const handleReset = () => {
    const duration = applyDurationFromInputs();

    chimedForRunRef.current = false;

    setCdState(
      resetCountdown(duration ?? cdState.durationMs),
    );

    setNowMs(Date.now());
  };

  const handleApplyPreset = (
    h: number,
    m: number,
    s: number,
    currentTime: number,
  ) => {
    setHoursInput(String(h));
    setMinutesInput(String(m));
    setSecondsInput(String(s));

    const parsed = parseCountdownDuration(h, m, s);

    if (parsed.ok) {
      setErrorMessage(null);
      chimedForRunRef.current = false;

      setCdState(resetCountdown(parsed.data));
      setNowMs(currentTime);
    }
  };

  const handleFieldEdit = (
    setter: (value: string) => void,
    raw: string,
    nextH: string,
    nextM: string,
    nextS: string,
    currentTime: number,
  ) => {
    setter(raw);

    if (
      nextH.trim() === '' ||
      nextM.trim() === '' ||
      nextS.trim() === ''
    ) {
      setErrorMessage(null);
      return;
    }

    const parsed = parseCountdownDuration(
      Number(nextH),
      Number(nextM),
      Number(nextS),
    );

    if (!parsed.ok) {
  setErrorMessage(parsed.error);
  return;
}

setErrorMessage(null);
chimedForRunRef.current = false;

setCdState(resetCountdown(parsed.data));
setNowMs(currentTime);
  };

  const isPresetActive = (preset: (typeof PRESETS)[number]) =>
    hoursInput === String(preset.h) &&
    minutesInput === String(preset.m) &&
    secondsInput === String(preset.s);

  const statusLabel = completed
    ? "Time's up!"
    : isRunning
      ? 'Timer running'
      : hasStarted
        ? 'Timer paused'
        : 'Ready to focus';

  const statusColor = completed
    ? 'bg-emerald-500'
    : isRunning
      ? 'bg-emerald-400 animate-pulse'
      : hasStarted
        ? 'bg-amber-400'
        : 'bg-slate-400';

  return (
    <div className="space-y-4">
      {/* Main Timer Dashboard */}
      <section className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <Timer className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Countdown Timer
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Set a duration. Stay on track.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <span className={`h-2 w-2 rounded-full ${statusColor}`} />
            <span className="text-[10px] font-extrabold text-slate-600 dark:text-slate-300">
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="space-y-5 p-4">
          {/* Countdown Visual */}
          <div
            className={`relative overflow-hidden rounded-3xl border px-3 py-6 text-center transition-colors ${
              completed
                ? 'border-emerald-400 bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 text-white'
                : 'border-slate-200 bg-gradient-to-br from-white via-slate-50 to-slate-100 text-slate-900 dark:border-slate-700 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 dark:text-white'
            }`}
          >
            <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border-[24px] border-slate-300/40 dark:border-white/[0.035]" />
            <div className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full border-[28px] border-slate-300/40 dark:border-white/[0.035]" />

            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-center gap-2">
                <Hourglass className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-slate-600 dark:text-slate-300">
                  {completed
                    ? 'Session completed'
                    : isRunning
                      ? 'Time remaining'
                      : hasStarted
                        ? 'Paused countdown'
                        : 'Your countdown'}
                </span>
              </div>

              {/* Circular Progress Dial */}
              <div className="relative mx-auto flex h-56 w-56 max-w-full items-center justify-center">
                <svg
                  viewBox="0 0 200 200"
                  className="absolute inset-0 h-full w-full"
                  role="img"
                  aria-label={`${progressPercent}% of countdown elapsed`}
                >
                  <defs>
                    <linearGradient
                      id="countdown-progress-gradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#a3e635" />
                    </linearGradient>
                  </defs>

                  {/* Outer decorative ring */}
                  <circle
                    cx="100"
                    cy="100"
                    r="98"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.07"
                    strokeWidth="1"
                  />

                  {/* Background track */}
                  <circle
                    cx="100"
                    cy="100"
                    r={CIRCLE_RADIUS}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.13"
                    strokeWidth="9"
                  />

                  {/* Progress ring */}
                  <circle
                    cx="100"
                    cy="100"
                    r={CIRCLE_RADIUS}
                    fill="none"
                    stroke={completed ? '#ffffff' : 'url(#countdown-progress-gradient)'}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={CIRCLE_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 100 100)"
                    className="transition-[stroke-dashoffset] duration-300"
                  />

                  {/* Small center decoration */}
                  <circle
                    cx="100"
                    cy="100"
                    r="72"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.07"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center justify-center">
                  <span className="mb-1 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    Remaining
                  </span>

                  <div className="font-mono text-[35px] font-black leading-none tracking-tight tabular-nums min-[400px]:text-[40px]">
                    {formatCountdownDuration(safeRemainingMs)}
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 dark:bg-white/10">
                    <Clock3 className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">
                      {progressPercent}% elapsed
                    </span>
                  </div>
                </div>
              </div>

              <div className="mx-auto flex max-w-xs items-center justify-between border-t border-slate-200 pt-3 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300">
                <span>0%</span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  {completed ? 'Completed' : `${remainingPercent}% left`}
                </span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Completion Message */}
          {completed && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/40">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                  Time&apos;s up! You reached the end.
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                  {soundEnabled
                    ? 'Your local completion chime has played.'
                    : 'Your completion chime is currently muted.'}
                  {' '}Reset the timer or start a new session.
                </p>
              </div>
            </div>
          )}

          {/* Duration Input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  Set your duration
                </h3>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  Enter the time you want to count down.
                </p>
              </div>

              <span className="rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                H : M : S
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  label: 'Hours',
                  value: hoursInput,
                  setter: setHoursInput,
                  next: (v: string): [string, string, string] => [v, minutesInput, secondsInput],
                  hint: 'HH',
                },
                {
                  label: 'Minutes',
                  value: minutesInput,
                  setter: setMinutesInput,
                  next: (v: string): [string, string, string] => [hoursInput, v, secondsInput],
                  hint: 'MM',
                },
                {
                  label: 'Seconds',
                  value: secondsInput,
                  setter: setSecondsInput,
                  next: (v: string): [string, string, string] => [hoursInput, minutesInput, v],
                  hint: 'SS',
                },
              ].map((field) => (
                <label key={field.label} className="min-w-0 space-y-1.5">
                  <span className="block text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {field.label}
                  </span>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:ring-emerald-950">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={field.value}
                      placeholder={field.hint}
                      disabled={isRunning}
                      onChange={(e) => {
                        const [h, m, s] = field.next(e.target.value);

                        handleFieldEdit(
                          field.setter,
                          e.target.value,
                          h,
                          m,
                          s,
                          Date.now(),
                        );
                      }}
                      className="w-full min-w-0 bg-transparent text-center font-mono text-xl font-black tabular-nums text-slate-900 outline-none placeholder:text-slate-300 disabled:opacity-50 dark:text-slate-100 dark:placeholder:text-slate-600"
                    />
                  </div>
                </label>
              ))}
            </div>

            {isRunning && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400">
                Pause the timer before changing its duration.
              </p>
            )}
          </div>

          {/* Preset Durations */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                Quick durations
              </h3>
              <span className="text-[10px] text-slate-400">
                One-tap setup
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((preset) => {
                const active = isPresetActive(preset);

                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isRunning}
                    onClick={() =>
                      handleApplyPreset(
                        preset.h,
                        preset.m,
                        preset.s,
                        Date.now(),
                      )
                    }
                    className={`rounded-xl border px-1.5 py-2.5 text-[10px] font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      active
                        ? 'border-emerald-400 bg-emerald-100 text-emerald-800 shadow-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error */}
          {errorMessage && (
            <AlertBanner
              variant="error"
              title="Invalid Duration"
              message={errorMessage}
            />
          )}

          {/* Main Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            {isRunning ? (
              <button
                type="button"
                onClick={handlePause}
                className="flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-3 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 active:scale-[0.98]"
              >
                <Pause className="h-4 w-4" />
                Pause Timer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-3 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                {hasStarted && !completed ? 'Resume Timer' : 'Start Timer'}
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Timer Statistics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Session overview
            </h3>
            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              A breakdown of your countdown.
            </p>
          </div>

          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
            <Zap className="h-4 w-4" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Clock3 className="h-3.5 w-3.5" />
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                Total duration
              </span>
            </div>

            <p className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
              {formatCountdownDuration(totalDurationMs)}
            </p>
            <p className="mt-1 text-[9px] text-slate-400">
              Original countdown
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <Hourglass className="h-3.5 w-3.5" />
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                Time elapsed
              </span>
            </div>

            <p className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
              {formatCountdownDuration(elapsedMs)}
            </p>
            <p className="mt-1 text-[9px] text-slate-400">
              Time already passed
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Timer className="h-3.5 w-3.5" />
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                Time remaining
              </span>
            </div>

            <p className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
              {formatCountdownDuration(safeRemainingMs)}
            </p>
            <p className="mt-1 text-[9px] text-slate-400">
              {completed ? 'Countdown finished' : 'Time left to go'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                <Zap className="h-3.5 w-3.5" />
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                Completion
              </span>
            </div>

            <p className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
              {progressPercent}%
            </p>
            <p className="mt-1 text-[9px] text-slate-400">
              Of timer completed
            </p>
          </div>
        </div>
      </section>

      {/* Sound Settings */}
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              soundEnabled
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {soundEnabled ? (
              <Bell className="h-4 w-4" />
            ) : (
              <BellOff className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
              Completion chime
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {soundEnabled
                ? 'A sound plays when the timer ends.'
                : 'Sound notifications are muted.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={soundEnabled}
          aria-label="Toggle completion chime"
          onClick={() => setSoundEnabled((prev) => !prev)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${
            soundEnabled
              ? 'bg-emerald-500'
              : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
              soundEnabled ? 'left-6' : 'left-1'
            }`}
          />
        </button>
      </section>

      {/* Technical Note */}
      <p className="px-1 text-center text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
        Timer accuracy is based on timestamps, not the visual refresh
        interval. It continues to calculate elapsed time correctly
        when you switch tabs or hide the Edge sidebar.
      </p>
    </div>
  );
}
