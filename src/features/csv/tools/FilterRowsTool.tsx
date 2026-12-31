import { useRef, useState } from 'react';
import { Plus, Play, Trash2 } from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import {
  getMaxColumnCount,
  type FilterCondition,
  type FilterOperator,
  type FilterRowsResult,
} from '../../../core/csv';
import { executeCsvAction } from '../../../workers/csvWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { CsvPreviewTable } from '../../../components/tool-shell/CsvPreviewTable';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

interface FilterRowsToolProps {
  settings: WorkbenchSettings;
}

interface FilterConditionState extends FilterCondition {
  id: number;
}

const OPERATORS: {
  value: FilterOperator;
  label: string;
  needsValue: boolean;
}[] = [
  { value: 'equals', label: 'Equals', needsValue: true },
  { value: 'notEquals', label: 'Does not equal', needsValue: true },
  { value: 'contains', label: 'Contains', needsValue: true },
  { value: 'notContains', label: 'Does not contain', needsValue: true },
  { value: 'greaterThan', label: 'Greater than', needsValue: true },
  { value: 'lessThan', label: 'Less than', needsValue: true },
  { value: 'isEmpty', label: 'Is empty', needsValue: false },
  { value: 'isNotEmpty', label: 'Is not empty', needsValue: false },
];

function createCondition(id: number): FilterConditionState {
  return {
    id,
    columnIndex: 0,
    operator: 'equals',
    value: '',
  };
}

export function FilterRowsTool({ settings }: FilterRowsToolProps) {
  const input = useCsvInputState();

  // IDs are local to this component instance.
  const conditionIdRef = useRef(2);

  // Track operations and prevent overlapping worker requests.
  const requestIdRef = useRef(0);
  const runLockRef = useRef(false);

  // Fixed initial ID: do not read refs inside the state initializer.
  const [conditions, setConditions] = useState<FilterConditionState[]>(() => [
    createCondition(1),
  ]);

  const [matchMode, setMatchMode] = useState<'and' | 'or'>('and');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const [resultState, setResultState] = useState<{
    sourceRef: unknown;
    data: FilterRowsResult;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const invalidateOperation = () => {
    requestIdRef.current += 1;
    setResultState(null);
    setError(null);
  };

  const activeResult =
    resultState && resultState.sourceRef === input.parsedTable
      ? resultState.data
      : null;

  const maxCols = input.parsedTable
    ? getMaxColumnCount(input.parsedTable)
    : 0;

  const updateCondition = (
    id: number,
    updates: Partial<FilterCondition>,
  ) => {
    invalidateOperation();

    setConditions((current) =>
      current.map((condition) =>
        condition.id === id ? { ...condition, ...updates } : condition,
      ),
    );
  };

  const addCondition = () => {
    invalidateOperation();

    const newCondition = createCondition(conditionIdRef.current++);

    setConditions((current) => [...current, newCondition]);
  };

  const removeCondition = (id: number) => {
    if (conditions.length <= 1) return;

    invalidateOperation();

    setConditions((current) =>
      current.filter((condition) => condition.id !== id),
    );
  };

  const handleRun = async () => {
    const table = input.parsedTable;

    if (!table || input.isParsing || runLockRef.current) return;

    runLockRef.current = true;

    const requestId = ++requestIdRef.current;

    // Capture a stable snapshot of the current filtering configuration.
    const options = {
      conditions: conditions.map(({ id: _id, ...condition }) => ({
        ...condition,
      })),
      matchMode,
      caseSensitive,
    };

    setError(null);
    setResultState(null);
    setIsRunning(true);

    try {
      const res = await executeCsvAction<FilterRowsResult>({
        type: 'filterRows',
        table,
        options,
      });

      // Ignore results if the input or configuration changed meanwhile.
      if (requestId !== requestIdRef.current) return;

      if (res.ok) {
        setResultState({
          sourceRef: table,
          data: res.data,
        });
      } else {
        setError(res.error);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Filtering failed unexpectedly. Please try again.',
        );
      }
    } finally {
      runLockRef.current = false;
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <CsvInputPanel
        rawText={input.rawText}
        delimiter={input.delimiter}
        hasHeaderRow={input.hasHeaderRow}
        fileName={input.fileName}
        parsedTable={input.parsedTable}
        parseError={input.parseError}
        parseErrorDetails={input.parseErrorDetails}
        isProcessing={input.isParsing}
        onRawTextChange={(txt, name) => {
          invalidateOperation();
          setConditions([createCondition(conditionIdRef.current++)]);
          input.setInputText(txt, name);
        }}
        onDelimiterChange={(value) => {
          invalidateOperation();
          input.setDelimiter(value);
        }}
        onHasHeaderRowChange={(value) => {
          invalidateOperation();
          input.setHasHeaderRow(value);
        }}
        onReset={() => {
          invalidateOperation();
          setConditions([createCondition(conditionIdRef.current++)]);
          setMatchMode('and');
          setCaseSensitive(false);
          input.reset();
        }}
      />

      {input.parsedTable && maxCols > 0 && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Filter Configuration
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Keep only rows that match your conditions. Original cell values
              remain unchanged.
            </p>
          </div>

          <div className="space-y-3">
            {conditions.map((condition, index) => {
              const selectedOperator = OPERATORS.find(
                (operator) => operator.value === condition.operator,
              );
              const needsValue = selectedOperator?.needsValue ?? true;

              return (
                <div
                  key={condition.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Condition {index + 1}
                    </span>

                    <button
                      type="button"
                      disabled={conditions.length === 1}
                      onClick={() => removeCondition(condition.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-rose-950/30"
                      title="Remove condition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">
                    <label className="space-y-1">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Column
                      </span>
                      <select
                        value={condition.columnIndex}
                        onChange={(event) =>
                          updateCondition(condition.id, {
                            columnIndex: Number(event.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {Array.from({ length: maxCols }, (_, i) => (
                          <option key={i} value={i}>
                            {input.parsedTable?.headers[i]?.trim() ||
                              `Column ${i + 1}`}{' '}
                            (#{i + 1})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Condition
                      </span>
                      <select
                        value={condition.operator}
                        onChange={(event) =>
                          updateCondition(condition.id, {
                            operator: event.target.value as FilterOperator,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {OPERATORS.map((operator) => (
                          <option key={operator.value} value={operator.value}>
                            {operator.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {needsValue && (
                    <label className="block space-y-1">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Value
                      </span>
                      <input
                        type="text"
                        value={condition.value ?? ''}
                        onChange={(event) =>
                          updateCondition(condition.id, {
                            value: event.target.value,
                          })
                        }
                        placeholder={
                          condition.operator === 'greaterThan' ||
                          condition.operator === 'lessThan'
                            ? 'Enter a number'
                            : 'Enter a value to match'
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addCondition}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add condition
          </button>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 pt-3 dark:border-slate-700">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Match</span>
              <select
                value={matchMode}
                onChange={(event) => {
                  invalidateOperation();
                  setMatchMode(event.target.value as 'and' | 'or');
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
              >
                <option value="and">ALL conditions (AND)</option>
                <option value="or">ANY condition (OR)</option>
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(event) => {
                  invalidateOperation();
                  setCaseSensitive(event.target.checked);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
              />
              Case sensitive
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning || input.isParsing}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Filtering rows...' : 'Apply Filters'}
          </button>

          {error && <AlertBanner variant="error" message={error} />}
        </section>
      )}

      {activeResult && input.parsedTable && (
        <div className="space-y-3">
          <AlertBanner
            variant="success"
            title={`Matched ${activeResult.matchedCount} of ${input.parsedTable.rows.length} rows`}
            message={`${activeResult.removedCount} row(s) excluded. Original data remains unchanged.`}
          />

          <CsvPreviewTable
            table={activeResult.table}
            title="Filtered CSV Preview"
          />

          <CsvExportBar
            table={activeResult.table}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `filtered-${input.fileName}` : 'filtered.csv'
            }
            summaryText={`Kept ${activeResult.matchedCount} row(s); excluded ${activeResult.removedCount}.`}
          />
        </div>
      )}
    </div>
  );
}