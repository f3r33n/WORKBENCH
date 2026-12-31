import { useState } from 'react';
import {
  ArrowRight,
  Binary,
  Code2,
  Database,
  Fingerprint,
  KeySquare,
  Link2,
  Search,
  Wrench,
} from 'lucide-react';
import {
  DEV_TOOL_ITEMS,
  type AppRoute,
  type DevToolId,
} from '../../app/navigation';

interface DevStudioHubProps {
  onNavigate: (route: AppRoute) => void;
}

const DEV_TOOL_ICONS: Record<DevToolId, typeof Link2> = {
  'url-encoder': Link2,
  'base64-codec': Binary,
  'html-escape': Code2,
  'sql-formatter': Database,
  'jwt-decoder': KeySquare,
  'hash-generator': Fingerprint,
};

const TOOL_ACCENTS = [
  'bg-teal-500 text-white',
  'bg-emerald-600 text-white',
  'bg-sky-500 text-white',
  'bg-indigo-500 text-white',
  'bg-amber-500 text-white',
  'bg-green-600 text-white',
];

export function DevStudioHub({ onNavigate }: DevStudioHubProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredTools = DEV_TOOL_ITEMS.filter(
    (item) =>
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.shortDescription.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-teal-200 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50/60 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500 text-white shadow-sm">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Developer Workspace
              </div>
              <h1 className="text-lg font-extrabold text-slate-900">
                Developer Utilities
              </h1>
              <p className="text-xs text-slate-600">
                Encode, decode, format, inspect, and generate common developer data.
              </p>
            </div>
          </div>

          <div className="relative w-full min-[460px]:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter developer tools..."
              className="w-full rounded-xl border border-teal-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          No developer tools match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Developer Tools
            </h2>
            <span className="text-[11px] text-slate-500">
              {filteredTools.length} tools
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 min-[860px]:grid-cols-3">
            {filteredTools.map((tool, index) => {
              const Icon = DEV_TOOL_ICONS[tool.id];
              const accentClass = TOOL_ACCENTS[index % TOOL_ACCENTS.length]!;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate({ kind: 'dev-tool', toolId: tool.id })}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition-all duration-150 hover:border-teal-400 hover:shadow-md"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs transition group-hover:scale-105 ${accentClass}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 group-hover:text-teal-800">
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
