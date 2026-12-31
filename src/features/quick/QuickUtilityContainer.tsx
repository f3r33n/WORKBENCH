
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getQuickUtilityItem,
  type AppRoute,
  type QuickUtilityId,
} from '../../app/navigation';

const LoremIpsumTool = lazy(() =>
  import('./tools/LoremIpsumTool').then((module) => ({
    default: module.LoremIpsumTool,
  })),
);

const RandomNumberTool = lazy(() =>
  import('./tools/RandomNumberTool').then((module) => ({
    default: module.RandomNumberTool,
  })),
);

const TimestampConverterTool = lazy(() =>
  import('./tools/TimestampConverterTool').then((module) => ({
    default: module.TimestampConverterTool,
  })),
);

const UuidGeneratorTool = lazy(() =>
  import('./tools/UuidGeneratorTool').then((module) => ({
    default: module.UuidGeneratorTool,
  })),
);

// Active Quick Utility Shell & Breadcrumb Header

interface QuickUtilityContainerProps {
  toolId: QuickUtilityId;
  onNavigate: (route: AppRoute) => void;
}

export function QuickUtilityContainer({
  toolId,
  onNavigate,
}: QuickUtilityContainerProps) {
  const toolMeta = getQuickUtilityItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'uuid-generator':
        return <UuidGeneratorTool />;
      case 'lorem-ipsum':
        return <LoremIpsumTool />;
      case 'random-number':
        return <RandomNumberTool />;
      case 'timestamp-converter':
        return <TimestampConverterTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'quick-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quick Utilities
          </button>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-emerald-800">{toolMeta.title}</span>
        </div>
      </div>

      <header className="rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-xs">
        <h1 className="text-base font-extrabold text-slate-900">{toolMeta.title}</h1>
        <p className="mt-0.5 text-xs text-slate-500">{toolMeta.shortDescription}</p>
      </header>

      <div key={toolId}>{renderTool()}</div>
    </div>
  );
}
