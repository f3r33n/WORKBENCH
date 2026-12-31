
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getCsvToolItem,
  type AppRoute,
  type CsvToolId,
} from '../../app/navigation';
import type { WorkbenchSettings } from '../../core/common/types';

// Load each CSV tool only when it is opened.
const CsvCompareTool = lazy(() =>
  import('./tools/CsvCompareTool').then((module) => ({
    default: module.CsvCompareTool,
  }))
);

const CsvToJsonTool = lazy(() =>
  import('./tools/CsvToJsonTool').then((module) => ({
    default: module.CsvToJsonTool,
  }))
);

const CsvViewerEditorTool = lazy(() =>
  import('./tools/CsvViewerEditorTool').then((module) => ({
    default: module.CsvViewerEditorTool,
  }))
);

const DelimiterDetectionTool = lazy(() =>
  import('./tools/DelimiterDetectionTool').then((module) => ({
    default: module.DelimiterDetectionTool,
  }))
);

const FindReplaceTool = lazy(() =>
  import('./tools/FindReplaceTool').then((module) => ({
    default: module.FindReplaceTool,
  }))
);

const JsonToCsvTool = lazy(() =>
  import('./tools/JsonToCsvTool').then((module) => ({
    default: module.JsonToCsvTool,
  }))
);

const MergeColumnsTool = lazy(() =>
  import('./tools/MergeColumnsTool').then((module) => ({
    default: module.MergeColumnsTool,
  }))
);

const RemoveBlankRowsTool = lazy(() =>
  import('./tools/RemoveBlankRowsTool').then((module) => ({
    default: module.RemoveBlankRowsTool,
  }))
);

const RemoveDuplicatesTool = lazy(() =>
  import('./tools/RemoveDuplicatesTool').then((module) => ({
    default: module.RemoveDuplicatesTool,
  }))
);

const SortRowsTool = lazy(() =>
  import('./tools/SortRowsTool').then((module) => ({
    default: module.SortRowsTool,
  }))
);

const FilterRowsTool = lazy(() =>
  import('./tools/FilterRowsTool').then((module) => ({
    default: module.FilterRowsTool,
  }))
);

const SplitColumnTool = lazy(() =>
  import('./tools/SplitColumnTool').then((module) => ({
    default: module.SplitColumnTool,
  }))
);

const TrimWhitespaceTool = lazy(() =>
  import('./tools/TrimWhitespaceTool').then((module) => ({
    default: module.TrimWhitespaceTool,
  }))
);

const JoinCsvTool = lazy(() =>
  import('./tools/JoinCsvTool').then((module) => ({
    default: module.JoinCsvTool,
  }))
);

const CsvValidatorTool = lazy(() =>
  import('./tools/CsvValidatorTool').then((module) => ({
    default: module.CsvValidatorTool,
  }))
);

// Active CSV Tool Shell & Breadcrumb Header

interface CsvToolContainerProps {
  toolId: CsvToolId;
  settings: WorkbenchSettings;
  onNavigate: (route: AppRoute) => void;
}

export function CsvToolContainer({
  toolId,
  settings,
  onNavigate,
}: CsvToolContainerProps) {
  const toolMeta = getCsvToolItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'viewer-editor':
        return <CsvViewerEditorTool settings={settings} />;
      case 'remove-duplicates':
        return <RemoveDuplicatesTool settings={settings} />;
      case 'remove-blank-rows':
        return <RemoveBlankRowsTool settings={settings} />;
      case 'trim-whitespace':
        return <TrimWhitespaceTool settings={settings} />;
      case 'find-replace':
        return <FindReplaceTool settings={settings} />;
      case 'sort-rows':
        return <SortRowsTool settings={settings} />;
      case 'filter-rows':
        return <FilterRowsTool settings={settings} />;
      case 'split-columns':
        return <SplitColumnTool settings={settings} />;
      case 'merge-columns':
        return <MergeColumnsTool settings={settings} />;
      case 'csv-to-json':
        return <CsvToJsonTool />;
      case 'json-to-csv':
        return <JsonToCsvTool settings={settings} />;
      case 'csv-comparison':
        return <CsvCompareTool />;
      case 'join-csv':
        return <JoinCsvTool settings={settings} />;
      case 'delimiter-detection':
        return <DelimiterDetectionTool settings={settings} />;
      case 'csv-validator':
        return <CsvValidatorTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'csv-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            CSV Tools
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
