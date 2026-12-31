
import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { WorkbenchSettings } from '../../../core/common/types';
import {
  addTableColumn,
  addTableRow,
  createEmptyCsvTable,
  getMaxColumnCount,
  removeTableColumn,
  removeTableRow,
  updateTableCell,
  updateTableHeader,
  type CsvTable,
} from '../../../core/csv';
import { CsvExportBar } from '../../../components/tool-shell/CsvExportBar';
import { CsvInputPanel } from '../../../components/tool-shell/CsvInputPanel';
import { useCsvInputState } from '../../../components/tool-shell/useCsvInputState';

// Tool 1: CSV Viewer and Editor

interface CsvViewerEditorToolProps {
  settings: WorkbenchSettings;
}

const EDITOR_PAGE_SIZE = 40;

export function CsvViewerEditorTool({ settings }: CsvViewerEditorToolProps) {
  const input = useCsvInputState();

  const [editedState, setEditedState] = useState<{
    sourceRef: CsvTable | null;
    table: CsvTable;
  } | null>(null);

  const [blankTable, setBlankTable] = useState<CsvTable | null>(null);
  const [page, setPage] = useState(0);

  // Keep edits associated with the exact source table they came from.
  const activeTable: CsvTable | null =
    editedState && editedState.sourceRef === input.parsedTable
      ? editedState.table
      : input.parsedTable ?? blankTable;

  const applyEdit = (updater: (prev: CsvTable) => CsvTable) => {
    if (!activeTable) return;

    const next = updater(activeTable);

    if (input.parsedTable) {
      setEditedState({
        sourceRef: input.parsedTable,
        table: next,
      });
    } else {
      setBlankTable(next);
    }
  };

  const handleResetAll = () => {
    input.reset();
    setEditedState(null);
    setBlankTable(null);
    setPage(0);
  };

  // Cell edits preserve header identity and row count.
  // Avoid scanning every row again on each keystroke.
  const maxCols = useMemo(
    () => (activeTable ? getMaxColumnCount(activeTable) : 0),
    [activeTable],
  );

  const totalRows = activeTable?.rows.length ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(totalRows / EDITOR_PAGE_SIZE),
  );

  const safePage = Math.min(page, totalPages - 1);
  const startIdx = safePage * EDITOR_PAGE_SIZE;

  const visibleRows = activeTable
    ? activeTable.rows.slice(startIdx, startIdx + EDITOR_PAGE_SIZE)
    : [];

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
          setEditedState(null);
          setBlankTable(null);
          setPage(0);
          input.setInputText(txt, name);
        }}
        onDelimiterChange={input.setDelimiter}
        onHasHeaderRowChange={input.setHasHeaderRow}
        onReset={handleResetAll}
        compact
      />

      {!activeTable && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-600">
            Want to build a CSV table from scratch without pasting first?
          </div>

          <button
            type="button"
            onClick={() => {
              setBlankTable(createEmptyCsvTable());
              setPage(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Blank Table
          </button>
        </div>
      )}

      {activeTable && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyEdit((t) => addTableRow(t))}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Row
                </button>

                <button
                  type="button"
                  onClick={() => applyEdit((t) => addTableColumn(t))}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 cursor-pointer"
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  Add Column
                </button>

                {editedState && editedState.sourceRef === input.parsedTable && (
                  <button
                    type="button"
                    onClick={() => setEditedState(null)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Revert Edits
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-600">
                <span>
                  {totalRows} row{totalRows === 1 ? '' : 's'} • {maxCols} col
                  {maxCols === 1 ? '' : 's'}
                </span>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>

                    <span>
                      {safePage + 1}/{totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages - 1, p + 1))
                      }
                      className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Editable Grid */}
            <div className="overflow-auto max-h-[360px]">
              <table className="w-full border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-100">
                  <tr>
                    <th className="w-10 border-b border-r border-slate-200 px-2 py-1.5 text-center text-[11px] font-semibold text-slate-400">
                      #
                    </th>

                    {Array.from({ length: maxCols }, (_, colIdx) => (
                      <th
                        key={colIdx}
                        className="min-w-[130px] border-b border-r border-slate-200 p-1"
                      >
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            aria-label={`Header column ${colIdx + 1}`}
                            value={activeTable.headers[colIdx] ?? ''}
                            onChange={(e) =>
                              applyEdit((t) =>
                                updateTableHeader(t, colIdx, e.target.value),
                              )
                            }
                            placeholder={`Column ${colIdx + 1}`}
                            className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-400"
                          />

                          {maxCols > 1 && (
                            <button
                              type="button"
                              title="Remove column"
                              aria-label={`Remove column ${colIdx + 1}`}
                              onClick={() =>
                                applyEdit((t) => removeTableColumn(t, colIdx))
                              }
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}

                    <th className="w-9 border-b border-slate-200 px-1" />
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((row, localIdx) => {
                    const rowIdx = startIdx + localIdx;

                    return (
                      <tr
                        key={rowIdx}
                        className="border-b border-slate-100 hover:bg-emerald-50/30"
                      >
                        <td className="border-r border-slate-100 bg-slate-50/70 px-2 py-1 text-center font-mono text-[11px] text-slate-400">
                          {rowIdx + 1}
                        </td>

                        {Array.from({ length: maxCols }, (_, colIdx) => (
                          <td key={colIdx} className="border-r border-slate-100 p-1">
                            <input
                              type="text"
                              aria-label={`Row ${rowIdx + 1} column ${colIdx + 1}`}
                              value={row[colIdx] ?? ''}
                              onChange={(e) =>
                                applyEdit((t) =>
                                  updateTableCell(
                                    t,
                                    rowIdx,
                                    colIdx,
                                    e.target.value,
                                  ),
                                )
                              }
                              className="w-full rounded border border-transparent bg-transparent px-2 py-1 font-mono text-[11px] text-slate-800 hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:focus:border-emerald-400 dark:focus:bg-slate-800 dark:focus:ring-emerald-400"
                            />
                          </td>
                        ))}

                        <td className="px-1 text-center">
                          <button
                            type="button"
                            title="Delete row"
                            aria-label={`Delete row ${rowIdx + 1}`}
                            onClick={() =>
                              applyEdit((t) => removeTableRow(t, rowIdx))
                            }
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <CsvExportBar
            table={activeTable}
            originalTable={input.parsedTable}
            settings={settings}
            defaultFileName={
              input.fileName ? `edited-${input.fileName}` : 'edited.csv'
            }
            summaryText="All cell values are preserved as strings (leading zeros untouched)."
          />
        </>
      )}
    </div>
  );
}
