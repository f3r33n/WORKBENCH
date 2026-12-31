import { ArrowLeft } from 'lucide-react';
import {
  getConverterToolItem,
  type AppRoute,
  type ConverterToolId,
} from '../../app/navigation';
import { NumberToWordsTool } from './tools/NumberToWordsTool';
import { RomanNumeralTool } from './tools/RomanNumeralTool';
import { UnitConverterTool } from './tools/UnitConverterTool';

// Active Converter Tool Shell & Breadcrumb Header

interface ConverterToolContainerProps {
  toolId: ConverterToolId;
  onNavigate: (route: AppRoute) => void;
}

export function ConverterToolContainer({
  toolId,
  onNavigate,
}: ConverterToolContainerProps) {
  const toolMeta = getConverterToolItem(toolId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'converter-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Converters
          </button>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="font-bold text-teal-800 dark:text-teal-300">{toolMeta.title}</span>
        </div>
      </div>

      <header className="rounded-2xl border border-teal-200 bg-white px-4 py-3 shadow-xs dark:border-teal-900 dark:bg-slate-900">
        <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-100">{toolMeta.title}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{toolMeta.shortDescription}</p>
      </header>

      <div key={toolId}>
        {toolId === 'number-to-words' ? (
          <NumberToWordsTool />
        ) : toolId === 'roman-numeral' ? (
          <RomanNumeralTool />
        ) : (
          <UnitConverterTool />
        )}
      </div>
    </div>
  );
}
