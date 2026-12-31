
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getDevToolItem,
  type AppRoute,
  type DevToolId,
} from '../../app/navigation';

const Base64Tool = lazy(() =>
  import('./tools/Base64Tool').then((module) => ({
    default: module.Base64Tool,
  })),
);

const HashGeneratorTool = lazy(() =>
  import('./tools/HashGeneratorTool').then((module) => ({
    default: module.HashGeneratorTool,
  })),
);

const HtmlEscapeTool = lazy(() =>
  import('./tools/HtmlEscapeTool').then((module) => ({
    default: module.HtmlEscapeTool,
  })),
);

const JwtDecoderTool = lazy(() =>
  import('./tools/JwtDecoderTool').then((module) => ({
    default: module.JwtDecoderTool,
  })),
);

const SqlFormatterTool = lazy(() =>
  import('./tools/SqlFormatterTool').then((module) => ({
    default: module.SqlFormatterTool,
  })),
);

const UrlEncoderTool = lazy(() =>
  import('./tools/UrlEncoderTool').then((module) => ({
    default: module.UrlEncoderTool,
  })),
);

// Active Developer Utility Shell & Breadcrumb Header

interface DevToolContainerProps {
  toolId: DevToolId;
  onNavigate: (route: AppRoute) => void;
}

export function DevToolContainer({ toolId, onNavigate }: DevToolContainerProps) {
  const toolMeta = getDevToolItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'url-encoder':
        return <UrlEncoderTool />;
      case 'base64-codec':
        return <Base64Tool />;
      case 'html-escape':
        return <HtmlEscapeTool />;
      case 'sql-formatter':
        return <SqlFormatterTool />;
      case 'jwt-decoder':
        return <JwtDecoderTool />;
      case 'hash-generator':
        return <HashGeneratorTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'dev-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Developer Utilities
          </button>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-teal-800">{toolMeta.title}</span>
        </div>
      </div>

      <header className="rounded-2xl border border-teal-200 bg-white px-4 py-3 shadow-xs">
        <h1 className="text-base font-extrabold text-slate-900">{toolMeta.title}</h1>
        <p className="mt-0.5 text-xs text-slate-500">{toolMeta.shortDescription}</p>
      </header>

      <div key={toolId}>{renderTool()}</div>
    </div>
  );
}
