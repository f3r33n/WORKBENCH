import { getMaxColumnCount, type CsvTable } from '../../core/csv';

// Reusable Column Multi-Select / Single-Select Picker

interface ColumnSelectorProps {
  table: CsvTable;
  selectedIndices: number[];
  onChange: (nextIndices: number[]) => void;
  label?: string;
  helperText?: string;
  allowAllToggle?: boolean;
  isAllSelected?: boolean;
  onToggleAll?: (all: boolean) => void;
}

export function ColumnSelector({
  table,
  selectedIndices,
  onChange,
  label = 'Target columns',
  helperText,
  allowAllToggle = false,
  isAllSelected = false,
  onToggleAll,
}: ColumnSelectorProps) {
  const maxCols = getMaxColumnCount(table);
  const selectedSet = new Set(selectedIndices);

  const toggleColumn = (colIdx: number) => {
    if (isAllSelected && onToggleAll) {
      onToggleAll(false);
      onChange([colIdx]);
      return;
    }

    if (selectedSet.has(colIdx)) {
      onChange(selectedIndices.filter((idx) => idx !== colIdx));
    } else {
      onChange([...selectedIndices, colIdx]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <div className="flex items-center gap-1.5">
          {allowAllToggle && onToggleAll && (
            <button
              type="button"
              onClick={() => onToggleAll(!isAllSelected)}
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                isAllSelected
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {isAllSelected ? 'All Columns Active' : 'Apply to All'}
            </button>
          )}
          {!isAllSelected && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {helperText && (
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{helperText}</p>)}

      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: maxCols }, (_, colIdx) => {
          const rawHeader = table.headers[colIdx] ?? '';
          const display = rawHeader.trim() === '' ? `Column ${colIdx + 1}` : rawHeader;
          const active = isAllSelected || selectedSet.has(colIdx);
          const orderIndex = selectedIndices.indexOf(colIdx);

          return (
            <button
              key={colIdx}
              type="button"
              aria-pressed={active}
              onClick={() => toggleColumn(colIdx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700'
              }`}
            >
              {!isAllSelected && orderIndex >= 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                  {orderIndex + 1}
                </span>
              )}
              <span className="min-w-0 max-w-[min(140px,35vw)] truncate" title={display}>
                {display}</span>
              <span className="text-[10px] opacity-60">#{colIdx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
