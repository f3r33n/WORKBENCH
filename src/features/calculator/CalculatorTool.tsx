
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator as CalculatorIcon,
  Check,
  Copy,
  Delete,
  History,
  Trash2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import { type AppRoute } from '../../app/navigation';
import {
  evaluateCalculatorExpression,
  toggleExpressionSign,
} from '../../core/calculator';
import { copyTextToClipboard } from '../../core/common/browserIO';
import type { CalculatorAngleUnit } from '../../core/common/types';
import { AlertBanner } from '../../components/tool-shell/AlertBanner';

interface CalculatorToolProps {
  defaultAngleUnit: CalculatorAngleUnit;
  onNavigate: (route: AppRoute) => void;
}

type CalculatorMode = 'basic' | 'scientific';

interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  angleUnit: CalculatorAngleUnit;
}

const MAX_HISTORY_ENTRIES = 25;
const COPY_FEEDBACK_DURATION_MS = 1500;

function normalizeMemoryValue(value: number): number | null {
  if (!Number.isFinite(value)) return null;

  const normalized = Number(value.toPrecision(12));
  return Number.isFinite(normalized) ? normalized : null;
}

export function CalculatorTool({
  defaultAngleUnit,
  onNavigate,
}: CalculatorToolProps) {
  const [mode, setMode] = useState<CalculatorMode>('basic');
  const [angleUnit, setAngleUnit] =
    useState<CalculatorAngleUnit>(defaultAngleUnit);

  const [expression, setExpression] = useState('');
  const [displayResult, setDisplayResult] = useState('0');
  const [lastNumericResult, setLastNumericResult] =
    useState<number | null>(null);

  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [memoryValue, setMemoryValue] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);



  // Prevent stale copy-feedback timers after unmount.
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const clearCopyFeedback = useCallback(() => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setCopiedResult(false);
  }, []);

  // --------------------------------------------------
  // Input handling
  // --------------------------------------------------

  const appendToken = useCallback(
    (token: string, startsFreshIfEvaluated: boolean) => {
      setErrorMessage(null);
      clearCopyFeedback();

      if (justEvaluated) {
        setJustEvaluated(false);

        if (startsFreshIfEvaluated) {
          setExpression(token);
          return;
        }

        const base =
          lastNumericResult !== null
            ? String(lastNumericResult)
            : displayResult;

        setExpression(`${base}${token}`);
        return;
      }

      setExpression((previous) => `${previous}${token}`);
    },
    [
      clearCopyFeedback,
      displayResult,
      justEvaluated,
      lastNumericResult,
    ],
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setDisplayResult('0');
    setLastNumericResult(null);
    setJustEvaluated(false);
    setErrorMessage(null);
    clearCopyFeedback();
  }, [clearCopyFeedback]);

  const handleBackspace = useCallback(() => {
    setErrorMessage(null);
    clearCopyFeedback();
    setJustEvaluated(false);
    setExpression((previous) => previous.slice(0, -1));
  }, [clearCopyFeedback]);

  const handleToggleSign = useCallback(() => {
    setErrorMessage(null);
    clearCopyFeedback();

    if (justEvaluated && lastNumericResult !== null) {
      const toggled = toggleExpressionSign(
        String(lastNumericResult),
      );

      setExpression(toggled);
      setJustEvaluated(false);
      return;
    }

    setExpression((previous) => toggleExpressionSign(previous));
  }, [
    clearCopyFeedback,
    justEvaluated,
    lastNumericResult,
  ]);

  // --------------------------------------------------
  // Evaluation
  // --------------------------------------------------

  const handleEvaluate = useCallback(() => {
    const targetExpression = expression.trim();

    if (targetExpression === '') {
      setErrorMessage('Enter an expression first.');
      return;
    }

    const result = evaluateCalculatorExpression(
      targetExpression,
      { angleUnit },
    );

    if (!result.ok) {
      setErrorMessage(result.error);
      setJustEvaluated(false);
      return;
    }

    setDisplayResult(result.data.formatted);
    setLastNumericResult(result.data.value);
    setErrorMessage(null);
    setJustEvaluated(true);
    clearCopyFeedback();

    setHistory((previous) => [
      {
        id: `${Date.now()}-${previous.length}`,
        expression: targetExpression,
        result: result.data.formatted,
        angleUnit,
      },
      ...previous,
    ].slice(0, MAX_HISTORY_ENTRIES));
  }, [angleUnit, clearCopyFeedback, expression]);

  // --------------------------------------------------
  // Memory
  // --------------------------------------------------

  const resolveValueForMemory = useCallback((): number | null => {
    if (expression.trim() !== '') {
      const result = evaluateCalculatorExpression(expression, {
        angleUnit,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return null;
      }

      setDisplayResult(result.data.formatted);
      setLastNumericResult(result.data.value);
      setJustEvaluated(true);
      setErrorMessage(null);

      return result.data.value;
    }

    return lastNumericResult ?? 0;
  }, [angleUnit, expression, lastNumericResult]);

  const handleMemoryClear = () => {
    setMemoryValue(0);
    setErrorMessage(null);
  };

  const handleMemoryRecall = () => {
    const formattedMemory = String(
      memoryValue === 0
        ? 0
        : Number(memoryValue.toPrecision(12)),
    );

    appendToken(formattedMemory, true);
  };


  const applyMemoryOperation = (operation: 'add' | 'subtract') => {
    const value = resolveValueForMemory();
    if (value === null) return;

    const next =
      operation === 'add'
        ? memoryValue + value
        : memoryValue - value;

    const normalized = normalizeMemoryValue(next);

    if (normalized === null) {
      setErrorMessage(
        'Memory operation exceeds the supported numeric range.',
      );
      return;
    }

    setMemoryValue(normalized);
    setErrorMessage(null);
  };

  const handleMemoryAdd = () => {
    applyMemoryOperation('add');
  };

  const handleMemorySubtract = () => {
    applyMemoryOperation('subtract');
  };

  // --------------------------------------------------
  // Copy and history
  // --------------------------------------------------

  const handleCopyResult = async () => {
    clearCopyFeedback();

    try {
      const success = await copyTextToClipboard(displayResult);

      if (!success) {
        setErrorMessage('Unable to copy the result.');
        return;
      }

      setCopiedResult(true);

      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedResult(false);
        copyTimeoutRef.current = null;
      }, COPY_FEEDBACK_DURATION_MS);
    } catch {
      setErrorMessage('Unable to copy the result.');
    }
  };

  const handleHistoryRecall = (item: HistoryEntry) => {
    setExpression(item.expression);
    setAngleUnit(item.angleUnit);
    setDisplayResult(item.result);
    setErrorMessage(null);
    setJustEvaluated(false);
    clearCopyFeedback();
  };

  // --------------------------------------------------
  // Keyboard support
  // --------------------------------------------------

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const activeTag = document.activeElement?.tagName;

      if (
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT'
      ) {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleEvaluate();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          handleClear();
        }

        return;
      }

      if (/^[0-9.]$/.test(event.key)) {
        event.preventDefault();
        appendToken(event.key, true);
      } else if (event.key === '(') {
        event.preventDefault();
        appendToken('(', true);
      } else if (
        event.key === ')' ||
        event.key === '%' ||
        event.key === '!' ||
        event.key === '^'
      ) {
        event.preventDefault();
        appendToken(event.key, false);
      } else if (
        event.key === '+' ||
        event.key === '-' ||
        event.key === '*' ||
        event.key === '/'
      ) {
        event.preventDefault();
        appendToken(event.key, false);
      } else if (event.key === 'Enter' || event.key === '=') {
        event.preventDefault();
        handleEvaluate();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
      } else if (
        event.key === 'Escape' ||
        event.key === 'Delete'
      ) {
        event.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    appendToken,
    handleBackspace,
    handleClear,
    handleEvaluate,
  ]);

  // --------------------------------------------------
  // Compact button styles
  // --------------------------------------------------

  const digitBtnClass =
    'min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100 active:scale-[0.97] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';

  const opBtnClass =
    'min-w-0 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.97] cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900';

  const sciBtnClass =
    'min-w-0 rounded-lg border border-indigo-200 bg-indigo-50 py-2 text-[11px] font-extrabold text-indigo-800 transition hover:bg-indigo-100 active:scale-[0.97] cursor-pointer dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900';

  const utilBtnClass =
    'min-w-0 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';

  const modeBtnClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
      active
        ? 'bg-emerald-600 text-white shadow-sm'
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white'
    }`;

  return (
    <div className="space-y-2.5">
      {/* Navigation and mode selector */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate({ kind: 'home' })}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </button>

        <div className="flex items-center gap-2">
          {mode === 'scientific' && (
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(['deg', 'rad'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setAngleUnit(unit)}
                  className={`rounded-md px-2.5 py-1 text-[10px] font-extrabold uppercase transition ${
                    angleUnit === unit
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          )}

          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('basic')}
              className={modeBtnClass(mode === 'basic')}
            >
              Basic
            </button>

            <button
              type="button"
              onClick={() => setMode('scientific')}
              className={modeBtnClass(mode === 'scientific')}
            >
              Scientific
            </button>
          </div>
        </div>
      </div>

      {/* Title */}
      <div className="flex items-center gap-2 px-1">
        <div className="rounded-lg bg-indigo-100 p-1.5 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          <CalculatorIcon className="h-4 w-4" />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Calculator
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            {mode === 'basic'
              ? 'Everyday calculations'
              : 'Advanced mathematical functions'}
          </p>
        </div>

        <span className="ml-auto rounded-full border border-slate-200 bg-white px-2 py-1 text-[9px] font-bold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Local
        </span>
      </div>

      {/* Calculator body */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        {/* Display */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-inner dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                {mode === 'scientific'
                  ? angleUnit.toUpperCase()
                  : 'BASIC'}
              </span>

              {memoryValue !== 0 && (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  M
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCopyResult()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              {copiedResult ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>

          <input
            type="text"
            value={expression}
            onChange={(event) => {
              setExpression(event.target.value);
              setJustEvaluated(false);
              setErrorMessage(null);
              clearCopyFeedback();
            }}
            placeholder="Enter expression..."
            aria-label="Calculator expression"
            autoComplete="off"
            spellCheck={false}
            className="w-full border-0 bg-transparent p-0 text-right font-mono text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:ring-0 dark:text-slate-200 dark:placeholder:text-slate-500"
          />

          <div className="my-2 h-px bg-slate-200 dark:bg-slate-700" />

          <div
            data-testid="calculator-result"
            aria-live="polite"
            aria-atomic="true"
            className="min-h-9 break-all text-right font-mono text-2xl font-black tracking-tight text-slate-900 dark:text-white"
          >
            {displayResult}
          </div>

          <div className="mt-1 text-right text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Result
          </div>
        </div>

        {/* Error */}
        {errorMessage && (
          <AlertBanner
            variant="error"
            title="Calculation Error"
            message={errorMessage}
          />
        )}

        {/* Memory controls */}
        <div className="flex items-center gap-1.5">
          <span className="shrink-0 px-1 text-[10px] font-extrabold text-amber-700 dark:text-amber-400">
            M: {Number(memoryValue.toPrecision(8))}
          </span>

          <div className="grid flex-1 grid-cols-5 gap-1">
            <button
              type="button"
              onClick={handleMemoryClear}
              className={utilBtnClass}
              title="Memory Clear"
            >
              MC
            </button>

            <button
              type="button"
              onClick={handleMemoryRecall}
              className={utilBtnClass}
              title="Memory Recall"
            >
              MR
            </button>

            <button
              type="button"
              onClick={handleMemoryAdd}
              className={utilBtnClass}
              title="Memory Add"
            >
              M+
            </button>

            <button
              type="button"
              onClick={handleMemorySubtract}
              className={utilBtnClass}
              title="Memory Subtract"
            >
              M-
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              className={utilBtnClass}
              title="Backspace"
              aria-label="Backspace"
            >
              <Delete className="mx-auto h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scientific functions */}
        {mode === 'scientific' && (
          <div className="space-y-1.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-2 dark:border-indigo-900 dark:bg-indigo-950/30">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                Scientific functions
              </span>
              <span className="text-[9px] font-semibold text-indigo-500 dark:text-indigo-400">
                {angleUnit.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              <button type="button" onClick={() => appendToken('sin(', true)} className={sciBtnClass}>sin</button>
              <button type="button" onClick={() => appendToken('cos(', true)} className={sciBtnClass}>cos</button>
              <button type="button" onClick={() => appendToken('tan(', true)} className={sciBtnClass}>tan</button>
              <button type="button" onClick={() => appendToken('sqrt(', true)} className={sciBtnClass}>√x</button>
              <button type="button" onClick={() => appendToken('^2', false)} className={sciBtnClass}>x²</button>

              <button type="button" onClick={() => appendToken('asin(', true)} className={sciBtnClass}>sin⁻¹</button>
              <button type="button" onClick={() => appendToken('acos(', true)} className={sciBtnClass}>cos⁻¹</button>
              <button type="button" onClick={() => appendToken('atan(', true)} className={sciBtnClass}>tan⁻¹</button>
              <button type="button" onClick={() => appendToken('^3', false)} className={sciBtnClass}>x³</button>
              <button type="button" onClick={() => appendToken('^', false)} className={sciBtnClass}>xʸ</button>

              <button type="button" onClick={() => appendToken('log(', true)} className={sciBtnClass}>log</button>
              <button type="button" onClick={() => appendToken('ln(', true)} className={sciBtnClass}>ln</button>
              <button type="button" onClick={() => appendToken('!', false)} className={sciBtnClass}>n!</button>
              <button type="button" onClick={() => appendToken('π', true)} className={sciBtnClass}>π</button>
              <button type="button" onClick={() => appendToken('e', true)} className={sciBtnClass}>e</button>
            </div>
          </div>
        )}

        {/* Main keypad */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Keypad
            </span>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button type="button" onClick={handleClear} className="rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-black text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300 dark:hover:bg-rose-900">AC</button>
            <button type="button" onClick={() => appendToken('(', true)} className={utilBtnClass}>(</button>
            <button type="button" onClick={() => appendToken(')', false)} className={utilBtnClass}>)</button>
            <button type="button" onClick={() => appendToken('/', false)} className={opBtnClass}>÷</button>

            <button type="button" onClick={() => appendToken('7', true)} className={digitBtnClass}>7</button>
            <button type="button" onClick={() => appendToken('8', true)} className={digitBtnClass}>8</button>
            <button type="button" onClick={() => appendToken('9', true)} className={digitBtnClass}>9</button>
            <button type="button" onClick={() => appendToken('*', false)} className={opBtnClass}>×</button>

            <button type="button" onClick={() => appendToken('4', true)} className={digitBtnClass}>4</button>
            <button type="button" onClick={() => appendToken('5', true)} className={digitBtnClass}>5</button>
            <button type="button" onClick={() => appendToken('6', true)} className={digitBtnClass}>6</button>
            <button type="button" onClick={() => appendToken('-', false)} className={opBtnClass}>−</button>

            <button type="button" onClick={() => appendToken('1', true)} className={digitBtnClass}>1</button>
            <button type="button" onClick={() => appendToken('2', true)} className={digitBtnClass}>2</button>
            <button type="button" onClick={() => appendToken('3', true)} className={digitBtnClass}>3</button>
            <button type="button" onClick={() => appendToken('+', false)} className={opBtnClass}>+</button>

            <button type="button" onClick={handleToggleSign} className={utilBtnClass}>+/−</button>
            <button type="button" onClick={() => appendToken('0', true)} className={digitBtnClass}>0</button>
            <button type="button" onClick={() => appendToken('.', true)} className={digitBtnClass}>.</button>
            <button type="button" onClick={() => appendToken('%', false)} className={opBtnClass}>%</button>
          </div>
        </div>

        {/* Calculate */}
        <button
          type="button"
          onClick={handleEvaluate}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-black text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99]"
        >
          = Calculate
        </button>

        <p className="text-center text-[9px] text-slate-400 dark:text-slate-500">
          Enter = Calculate · Backspace = Delete · Esc = Clear
        </p>
      </section>

      {/* History */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setHistoryOpen((previous) => !previous)}
          aria-expanded={historyOpen}
          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <div className="flex min-w-0 items-center gap-2">
            <History className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />

            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              History
            </span>

            <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
              {history.length}
            </span>
          </div>

          {historyOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {historyOpen && (
          <div className="space-y-2 border-t border-slate-100 p-2.5 dark:border-slate-800">
            {history.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear history
                </button>
              </div>
            )}

            {history.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
                Your calculations will appear here.
              </p>
            ) : (
              <div className="max-h-44 space-y-1.5 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleHistoryRecall(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-800 dark:hover:bg-slate-800/70"
                    title="Load this expression into the calculator"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {item.expression}
                      </p>
                      <p className="truncate font-mono text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        = {item.result}
                      </p>
                    </div>

                    <span className="shrink-0 text-[9px] font-bold uppercase text-slate-400">
                      {item.angleUnit}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
