import { ArrowLeft } from 'lucide-react';
import {
  getTimeToolItem,
  type AppRoute,
  type TimeToolId,
} from '../../app/navigation';
import { CountdownTimerTool } from './tools/CountdownTimerTool';
import { StopwatchTool } from './tools/StopwatchTool';

// Active Time Tool Shell & Breadcrumb Header

interface TimeToolContainerProps {
  toolId: TimeToolId;
  onNavigate: (route: AppRoute) => void;
}

export function TimeToolContainer({ toolId, onNavigate }: TimeToolContainerProps) {
  const toolMeta = getTimeToolItem(toolId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'time-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Time Tools
          </button>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-emerald-800">{toolMeta.title}</span>
        </div>
      </div>

      <header className="rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-xs">
        <h1 className="text-base font-extrabold text-slate-900">{toolMeta.title}</h1>
        <p className="mt-0.5 text-xs text-slate-500">{toolMeta.shortDescription}</p>
      </header>

      <div key={toolId}>
        {toolId === 'stopwatch' ? <StopwatchTool /> : <CountdownTimerTool />}
      </div>
    </div>
  );
}
