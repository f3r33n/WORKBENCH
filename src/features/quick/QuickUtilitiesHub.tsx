import { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Dices,
  FileType,
  Hash,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  QUICK_UTILITY_ITEMS,
  type AppRoute,
  type QuickUtilityId,
} from '../../app/navigation';

interface QuickUtilitiesHubProps {
  onNavigate: (route: AppRoute) => void;
}

const QUICK_TOOL_ICONS: Record<QuickUtilityId, typeof Hash> = {
  'uuid-generator': Hash,
  'lorem-ipsum': FileType,
  'random-number': Dices,
  'timestamp-converter': Clock,
};

const TOOL_ACCENTS = [
  'bg-orange-500 text-white',
  'bg-amber-500 text-white',
  'bg-yellow-600 text-white',
  'bg-rose-500 text-white',
];

export function QuickUtilitiesHub({ onNavigate }: QuickUtilitiesHubProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredTools = QUICK_UTILITY_ITEMS.filter(
    (item) =>
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.shortDescription.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 via-amber-50/70 to-orange-50/60 p-4 shadow-xs dark:border-slate-700 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
                Everyday Workspace
              </div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Quick Utilities
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Handy tools for generating IDs, placeholder text, random numbers, and timestamps.
              </p>
            </div>
          </div>

          <div className="relative w-full min-[460px]:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter quick utilities..."
              className="w-full rounded-xl border border-orange-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>
      </section>

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          No quick utilities match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Utilities
            </h2>
            <span className="text-[11px] text-slate-500">
              {filteredTools.length} tools
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 min-[860px]:grid-cols-3">
            {filteredTools.map((tool, index) => {
              const Icon = QUICK_TOOL_ICONS[tool.id];
              const accentClass = TOOL_ACCENTS[index % TOOL_ACCENTS.length]!;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate({ kind: 'quick-tool', toolId: tool.id })}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition-all duration-150 hover:border-orange-400 hover:shadow-md"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs transition group-hover:scale-105 ${accentClass}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 group-hover:text-orange-800">
                        {tool.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {tool.shortDescription}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
