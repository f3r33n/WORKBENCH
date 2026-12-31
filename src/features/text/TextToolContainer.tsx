
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getTextToolItem,
  type AppRoute,
  type TextToolId,
} from '../../app/navigation';

const CaseConverterTool = lazy(() =>
  import('./tools/CaseConverterTool').then((module) => ({
    default: module.CaseConverterTool,
  })),
);

const ExtractEmailsUrlsTool = lazy(() =>
  import('./tools/ExtractEmailsUrlsTool').then((module) => ({
    default: module.ExtractEmailsUrlsTool,
  })),
);

const ReadingTimeTool = lazy(() =>
  import('./tools/ReadingTimeTool').then((module) => ({
    default: module.ReadingTimeTool,
  })),
);

const RegexTesterTool = lazy(() =>
  import('./tools/RegexTesterTool').then((module) => ({
    default: module.RegexTesterTool,
  })),
);

const RemoveDuplicateLinesTool = lazy(() =>
  import('./tools/RemoveDuplicateLinesTool').then((module) => ({
    default: module.RemoveDuplicateLinesTool,
  })),
);

const SortLinesTool = lazy(() =>
  import('./tools/SortLinesTool').then((module) => ({
    default: module.SortLinesTool,
  })),
);

const TextDiffTool = lazy(() =>
  import('./tools/TextDiffTool').then((module) => ({
    default: module.TextDiffTool,
  })),
);

const TextEditorTool = lazy(() =>
  import('./tools/TextEditorTool').then((module) => ({
    default: module.TextEditorTool,
  })),
);

const TextFindReplaceTool = lazy(() =>
  import('./tools/TextFindReplaceTool').then((module) => ({
    default: module.TextFindReplaceTool,
  })),
);

const TextToSlugTool = lazy(() =>
  import('./tools/TextToSlugTool').then((module) => ({
    default: module.TextToSlugTool,
  })),
);

const WordCharacterCounterTool = lazy(() =>
  import('./tools/WordCharacterCounterTool').then((module) => ({
    default: module.WordCharacterCounterTool,
  })),
);

// Active Text Tool Shell & Breadcrumb Header

interface TextToolContainerProps {
  toolId: TextToolId;
  onNavigate: (route: AppRoute) => void;
}

export function TextToolContainer({ toolId, onNavigate }: TextToolContainerProps) {
  const toolMeta = getTextToolItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'text-diff':
        return <TextDiffTool />;
      case 'remove-duplicate-lines':
        return <RemoveDuplicateLinesTool />;
      case 'sort-lines':
        return <SortLinesTool />;
      case 'case-converter':
        return <CaseConverterTool />;
      case 'word-counter':
        return <WordCharacterCounterTool />;
      case 'regex-tester':
        return <RegexTesterTool />;
      case 'extract-emails-urls':
        return <ExtractEmailsUrlsTool />;
      case 'text-find-replace':
        return <TextFindReplaceTool />;
      case 'text-to-slug':
        return <TextToSlugTool />;
      case 'reading-time':
        return <ReadingTimeTool />;
      case 'text-editor':
        return <TextEditorTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'text-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Text Tools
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
