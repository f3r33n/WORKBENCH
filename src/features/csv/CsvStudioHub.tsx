import { useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Braces,
  Columns3,
  CopyMinus,
  Eraser,
  FileDiff,
  FileSpreadsheet,
  Filter,
  GitCompareArrows,
  GitMerge,
  Merge,
  Search,
  Sparkles,
  Split,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import { CSV_TOOL_ITEMS, type AppRoute, type CsvToolId } from '../../app/navigation';

// CSV Studio Category Page (Displays All 15 CSV Tools)

interface CsvStudioHubProps {
  onNavigate: (route: AppRoute) => void;
}

const TOOL_ICONS: Record<CsvToolId, typeof Table2> = {
  'viewer-editor': Table2,
  'remove-duplicates': CopyMinus,
  'remove-blank-rows': Eraser,
  'trim-whitespace': Sparkles,
  'find-replace': Search,
  'sort-rows': ArrowDownUp,
  'filter-rows': Filter,
  'split-columns': Split,
  'merge-columns': Merge,
  'csv-to-json': Braces,
  'json-to-csv': FileSpreadsheet,
  'csv-comparison': GitCompareArrows,
  'join-csv': GitMerge,
  'delimiter-detection': Columns3,
  'csv-validator': ShieldCheck,
};


const TOOL_ACCENTS: string[] = [
  'bg-emerald-500 text-white',
  'bg-teal-500 text-white',
  'bg-sky-500 text-white',
  'bg-amber-500 text-white',
  'bg-violet-500 text-white',
  'bg-green-600 text-white',
];

export function CsvStudioHub({ onNavigate }: CsvStudioHubProps) {
  const [query, setQuery] = useState('');

  const filteredTools = CSV_TOOL_ITEMS.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.shortDescription.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Studio Banner */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50/70 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
              <FileDiff className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Phase 1 • Active Studio
              </div>
              <h1 className="text-lg font-extrabold text-slate-900">CSV Tools</h1>
              <p className="text-xs text-slate-600">
                15 tools for editing, cleaning, validating, converting, and comparing CSVs.
              </p>
            </div>
          </div>

          <div className="relative w-full min-[460px]:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter CSV tools..."
              className="w-full rounded-xl border border-emerald-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* CSV Tool Cards */}
      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          No CSV tools match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 min-[860px]:grid-cols-3 gap-2.5">
          {filteredTools.map((tool, index) => {
            const Icon = TOOL_ICONS[tool.id];
            const accentClass = TOOL_ACCENTS[index % TOOL_ACCENTS.length]!;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate({ kind: 'csv-tool', toolId: tool.id })}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs hover:border-emerald-400 hover:shadow-md transition-all duration-150 cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs group-hover:scale-105 transition ${accentClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:translate-x-0.5 group-hover:text-emerald-600 transition" />
                  </div>

                  <div>
                    <h2 className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-800">
                      {tool.title}
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {tool.shortDescription}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
