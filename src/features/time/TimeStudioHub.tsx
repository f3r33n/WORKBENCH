import { ArrowRight, Clock, Hourglass, Timer } from 'lucide-react';
import {
  TIME_TOOL_ITEMS,
  type AppRoute,
  type TimeToolId,
} from '../../app/navigation';

// Time Tools Studio Hub Page (Stopwatch & Countdown Timer)

interface TimeStudioHubProps {
  onNavigate: (route: AppRoute) => void;
}

const TOOL_ICONS: Record<TimeToolId, typeof Timer> = {
  stopwatch: Timer,
  countdown: Hourglass,
};

const TOOL_ACCENTS: Record<TimeToolId, string> = {
  stopwatch: 'bg-emerald-500 text-white',
  countdown: 'bg-amber-500 text-white',
};

export function TimeStudioHub({ onNavigate }: TimeStudioHubProps) {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-amber-50/40 to-emerald-50/70 p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Time Tools
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Time Tools</h1>
            <p className="text-xs text-slate-600">
              Timestamp-accurate Stopwatch and Countdown Timer designed to stay reliable
              even when tabs or side panels become inactive.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
        {TIME_TOOL_ITEMS.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate({ kind: 'time-tool', toolId: tool.id })}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs hover:border-emerald-400 hover:shadow-md transition-all duration-150 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-2xs group-hover:scale-105 transition ${TOOL_ACCENTS[tool.id]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:translate-x-0.5 group-hover:text-emerald-600 transition" />
                </div>

                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-800">
                    {tool.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {tool.shortDescription}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
