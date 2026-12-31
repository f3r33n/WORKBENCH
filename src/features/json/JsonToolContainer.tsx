
import { lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getJsonToolItem,
  type AppRoute,
  type JsonToolId,
} from '../../app/navigation';

// Load each JSON tool only when it is selected.
const JsonCompareTool = lazy(() =>
  import('./tools/JsonCompareTool').then((module) => ({
    default: module.JsonCompareTool,
  }))
);

const JsonFormatterTool = lazy(() =>
  import('./tools/JsonFormatterTool').then((module) => ({
    default: module.JsonFormatterTool,
  }))
);

const JsonMinifierTool = lazy(() =>
  import('./tools/JsonMinifierTool').then((module) => ({
    default: module.JsonMinifierTool,
  }))
);

const JsonSearchTool = lazy(() =>
  import('./tools/JsonSearchTool').then((module) => ({
    default: module.JsonSearchTool,
  }))
);

const JsonToTypeScriptTool = lazy(() =>
  import('./tools/JsonToTypeScriptTool').then((module) => ({
    default: module.JsonToTypeScriptTool,
  }))
);



const JsonValidatorTool = lazy(() =>
  import('./tools/JsonValidatorTool').then((module) => ({
    default: module.JsonValidatorTool,
  }))
);

const JsonPathTool = lazy(() =>
  import('./tools/JsonPathTool').then((module) => ({
    default: module.JsonPathTool,
  }))
);

const JsonSchemaValidatorTool = lazy(() =>
  import('./tools/JsonSchemaValidatorTool').then((module) => ({
    default: module.JsonSchemaValidatorTool,
  }))
);

const YamlJsonConverterTool = lazy(() =>
  import('./tools/YamlJsonConverterTool').then((module) => ({
    default: module.YamlJsonConverterTool,
  }))
);

// Active JSON Tool Shell & Breadcrumb Header

interface JsonToolContainerProps {
  toolId: JsonToolId;
  onNavigate: (route: AppRoute) => void;
}

export function JsonToolContainer({ toolId, onNavigate }: JsonToolContainerProps) {
  const toolMeta = getJsonToolItem(toolId);

  const renderTool = () => {
    switch (toolId) {
      case 'formatter':
        return <JsonFormatterTool />;
      case 'minifier':
        return <JsonMinifierTool />;
      case 'validator':
        return <JsonValidatorTool />;
      case 'compare':
        return <JsonCompareTool />;
      case 'search':
        return <JsonSearchTool />;
      case 'to-typescript':
        return <JsonToTypeScriptTool />;
      case 'json-path':
        return <JsonPathTool />;
      case 'json-schema':
        return <JsonSchemaValidatorTool />;
      case 'yaml-json':
        return <YamlJsonConverterTool />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'json-studio' })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            JSON Tools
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
