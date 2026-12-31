
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMaxColumnCount, type CsvTable } from '../../core/csv';

// Paginated CSV Table Preview (Safe for Large Datasets)

interface CsvPreviewTableProps {
  table: CsvTable;
  title?: string;
  pageSize?: number;
  highlightColumnIndices?: number[];
  maxHeightClass?: string;
}

export function CsvPreviewTable({
  table,
  title = 'Preview',
  pageSize = 50,
  highlightColumnIndices = [],
  maxHeightClass = 'max-h-[300px]',
}: CsvPreviewTableProps) {
  const [page, setPage] = useState(0);
  const [previousTable, setPreviousTable] = useState(table);

  // Reset pagination when a different table object is supplied.
  if (previousTable !== table) {
    setPreviousTable(table);
    setPage(0);
  }

  // Protect against invalid page sizes.
  const safePageSize =
    Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 50;

  const maxCols = getMaxColumnCount(table);
  const totalRows = table.rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / safePageSize));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * safePageSize;
  const visibleRows = table.rows.slice(start, start + safePageSize);
  const highlightSet = new Set(highlightColumnIndices);

  const hasData = totalRows > 0 && maxCols > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800/80">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {title}
          </span>

          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {totalRows} row{totalRows === 1 ? '' : 's'} • {maxCols} col
            {maxCols === 1 ? '' : 's'}
          </span>
        </div>

        {hasData && totalPages > 1 && (
          <div
            className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
            aria-label="Table pagination"
          >
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:hover:bg-slate-600"
              aria-label="Previous rows"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <span
              className="whitespace-nowrap tabular-nums"
              aria-live="polite"
              aria-atomic="true"
            >
              {start + 1}–{Math.min(start + safePageSize, totalRows)} of{' '}
              {totalRows}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() =>
                setPage((p) => Math.min(totalPages - 1, p + 1))
              }
              className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:hover:bg-slate-600"
              aria-label="Next rows"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className={`overflow-auto ${maxHeightClass}`}>
        {!hasData ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {totalRows === 0 ? 'No data rows to display' : 'No columns found'}
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Import a CSV file containing data to see its preview here.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">
              {title}: {totalRows} rows and {maxCols} columns
            </caption>

            <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <tr>
                <th className="w-10 border-b border-r border-slate-200 px-2.5 py-1.5 text-center font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                  #
                </th>

                {Array.from({ length: maxCols }, (_, colIdx) => {
                  const label = table.headers[colIdx] ?? '';
                  const isMissing = label.trim() === '';
                  const highlighted = highlightSet.has(colIdx);

                  return (
                    <th
                      key={colIdx}
                      scope="col"
                      className={`whitespace-nowrap border-b border-r border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700 ${
                        highlighted
                          ? 'bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : ''
                      }`}
                    >
                      {isMissing ? (
                        <span className="italic text-slate-400 dark:text-slate-500">
                          (Header {colIdx + 1})
                        </span>
                      ) : (
                        label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((row, rIdx) => (
                <tr
                  key={start + rIdx}
                  className="border-b border-slate-100 transition-colors hover:bg-emerald-50/40 dark:border-slate-800 dark:hover:bg-emerald-950/20"
                >
                  <td className="border-r border-slate-100 bg-slate-50/50 px-2 py-1.5 text-center font-mono text-[11px] text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500">
                    {start + rIdx + 1}
                  </td>

                  {Array.from({ length: maxCols }, (_, colIdx) => {
                    const cell = row[colIdx] ?? '';
                    const highlighted = highlightSet.has(colIdx);

                    return (
                      <td
                        key={colIdx}
                        title={cell}
                        className={`max-w-[220px] truncate whitespace-pre border-r border-slate-100 px-2.5 py-1.5 font-mono text-[11px] dark:border-slate-800 ${
                          highlighted
                            ? 'bg-emerald-50/40 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cell === '' ? (
                          <span className="italic text-slate-300 dark:text-slate-600">
                            empty
                          </span>
                        ) : (
                          cell
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
