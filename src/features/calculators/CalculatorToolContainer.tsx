
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getCalculatorToolItem,
  type AppRoute,
  type CalculatorToolId,
} from '../../app/navigation';

const AgeCalculatorTool = lazy(() =>
  import('./tools/AgeCalculatorTool').then((module) => ({
    default: module.AgeCalculatorTool,
  })),
);

const DateDifferenceTool = lazy(() =>
  import('./tools/DateDifferenceTool').then((module) => ({
    default: module.DateDifferenceTool,
  })),
);

const DiscountCalculatorTool = lazy(() =>
  import('./tools/DiscountCalculatorTool').then((module) => ({
    default: module.DiscountCalculatorTool,
  })),
);

const GstCalculatorTool = lazy(() =>
  import('./tools/GstCalculatorTool').then((module) => ({
    default: module.GstCalculatorTool,
  })),
);

const PercentageCalculatorTool = lazy(() =>
  import('./tools/PercentageCalculatorTool').then((module) => ({
    default: module.PercentageCalculatorTool,
  })),
);

const TipCalculatorTool = lazy(() =>
  import('./tools/TipCalculatorTool').then((module) => ({
    default: module.TipCalculatorTool,
  })),
);

interface CalculatorToolContainerProps {
  toolId: CalculatorToolId;
  onNavigate: (route: AppRoute) => void;
}

// Active Calculator Tool Shell & Breadcrumb Header

export function CalculatorToolContainer({
  toolId,
  onNavigate,
}: CalculatorToolContainerProps) {
  const toolMeta = getCalculatorToolItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'percentage':
        return <PercentageCalculatorTool />;
      case 'age':
        return <AgeCalculatorTool />;
      case 'date-difference':
        return <DateDifferenceTool />;
      case 'discount':
        return <DiscountCalculatorTool />;
      case 'tip':
        return <TipCalculatorTool />;
      case 'gst':
        return <GstCalculatorTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'calculators-hub' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Calculators
          </button>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-emerald-800">{toolMeta.title}</span>
        </div>
      </div>

      <header className="rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-xs">
        <h1 className="text-base font-extrabold text-slate-900">
          {toolMeta.title}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          {toolMeta.shortDescription}
        </p>
      </header>

      <div key={toolId}>{renderTool()}</div>
    </div>
  );
}
