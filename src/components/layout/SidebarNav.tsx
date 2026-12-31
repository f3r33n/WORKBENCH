import { useState } from 'react';

import {
  ArrowLeftRight,
  Braces,
  Calculator,
  ChevronDown,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileText,
  Home,
  KeyRound,
  Minus,
  Monitor,
  Moon,
  Percent,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';

import {
  CALCULATOR_TOOL_ITEMS,
  CONVERTER_TOOL_ITEMS,
  CSV_TOOL_ITEMS,
  DEV_TOOL_ITEMS,
  JSON_TOOL_ITEMS,
  MAIN_CATEGORIES,
  QUICK_UTILITY_ITEMS,
  TEXT_TOOL_ITEMS,
  TIME_TOOL_ITEMS,
  type AppRoute,
  type CategoryId,
} from '../../app/navigation';

import { stepZoomPercent } from '../../core/common/settings';

import {
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  type ThemeMode,
} from '../../core/common/types';

interface SidebarNavProps {
  route: AppRoute;
  themeMode: ThemeMode;
  zoomPercent: number;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeZoomPercent: (zoom: number) => void;
  onNavigate: (nextRoute: AppRoute) => void;
  onCloseMobileDrawer?: () => void;
}

const CATEGORY_STYLES: Record<
  CategoryId,
  {
    icon: LucideIcon;
    color: string;
    active: string;
  }
> = {
  csv: {
    icon: FileSpreadsheet,
    color: 'text-emerald-600 dark:text-emerald-400',
    active: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  json: {
    icon: Braces,
    color: 'text-violet-600 dark:text-violet-400',
    active: 'bg-violet-50 dark:bg-violet-950/50',
  },
  password: {
    icon: KeyRound,
    color: 'text-sky-600 dark:text-sky-400',
    active: 'bg-sky-50 dark:bg-sky-950/50',
  },
  text: {
    icon: FileText,
    color: 'text-amber-600 dark:text-amber-400',
    active: 'bg-amber-50 dark:bg-amber-950/50',
  },
  dev: {
    icon: Wrench,
    color: 'text-teal-600 dark:text-teal-400',
    active: 'bg-teal-50 dark:bg-teal-950/50',
  },
  quick: {
    icon: Sparkles,
    color: 'text-orange-600 dark:text-orange-400',
    active: 'bg-orange-50 dark:bg-orange-950/50',
  },
  converters: {
    icon: ArrowLeftRight,
    color: 'text-cyan-600 dark:text-cyan-400',
    active: 'bg-cyan-50 dark:bg-cyan-950/50',
  },
  calculator: {
    icon: Calculator,
    color: 'text-indigo-600 dark:text-indigo-400',
    active: 'bg-indigo-50 dark:bg-indigo-950/50',
  },
  calculators: {
    icon: Percent,
    color: 'text-emerald-600 dark:text-emerald-400',
    active: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  time: {
    icon: Clock,
    color: 'text-sky-600 dark:text-sky-400',
    active: 'bg-sky-50 dark:bg-sky-950/50',
  },
};

const CATEGORY_ROUTES: Record<CategoryId, AppRoute> = {
  csv: { kind: 'csv-studio' },
  json: { kind: 'json-studio' },
  password: { kind: 'password-generator' },
  text: { kind: 'text-studio' },
  dev: { kind: 'dev-studio' },
  quick: { kind: 'quick-studio' },
  converters: { kind: 'converter-studio' },
  calculator: { kind: 'calculator' },
  calculators: { kind: 'calculators-hub' },
  time: { kind: 'time-studio' },
};

const INITIAL_EXPANDED_STATE: Record<CategoryId, boolean> = {
  csv: false,
  json: false,
  password: false,
  text: false,
  dev: false,
  quick: false,
  converters: false,
  calculator: false,
  calculators: false,
  time: false,
};

function getActiveCategory(route: AppRoute): CategoryId | null {
  switch (route.kind) {
    case 'csv-studio':
    case 'csv-tool':
      return 'csv';

    case 'json-studio':
    case 'json-tool':
      return 'json';

    case 'password-generator':
      return 'password';

    case 'text-studio':
    case 'text-tool':
      return 'text';

    case 'dev-studio':
    case 'dev-tool':
      return 'dev';

    case 'quick-studio':
    case 'quick-tool':
      return 'quick';

    case 'converter-studio':
    case 'converter-tool':
      return 'converters';

    case 'calculator':
      return 'calculator';

    case 'calculators-hub':
    case 'calculator-tool':
      return 'calculators';

    case 'time-studio':
    case 'time-tool':
      return 'time';

    default:
      return null;
  }
}

export function SidebarNav({
  route,
  themeMode,
  zoomPercent,
  onChangeThemeMode,
  onChangeZoomPercent,
  onNavigate,
  onCloseMobileDrawer,
}: SidebarNavProps) {
  const activeCategory = getActiveCategory(route);

  const [expanded, setExpanded] = useState<
    Record<CategoryId, boolean>
  >(INITIAL_EXPANDED_STATE);

  const [previousActiveCategory, setPreviousActiveCategory] =
    useState<CategoryId | null>(activeCategory);

  // Automatically expand a category when navigation enters one of its tools.
  if (activeCategory !== previousActiveCategory) {
    setPreviousActiveCategory(activeCategory);

    if (activeCategory) {
      setExpanded((previous) => ({
        ...previous,
        [activeCategory]: true,
      }));
    }
  }

  const navigateAndClose = (nextRoute: AppRoute) => {
    onNavigate(nextRoute);
    onCloseMobileDrawer?.();
  };

  const toggleExpand = (categoryId: CategoryId) => {
    setExpanded((previous) => ({
      ...previous,
      [categoryId]: !previous[categoryId],
    }));
  };

  const isToolActive = (kind: string, toolId: string) => {
    return (
      route.kind === kind &&
      'toolId' in route &&
      route.toolId === toolId
    );
  };

  const renderToolButton = (
    toolId: string,
    title: string,
    active: boolean,
    onClick: () => void,
  ) => (
    <button
      key={toolId}
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group flex min-h-8 w-full min-w-0 items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
        active
          ? 'bg-emerald-600 font-semibold text-white shadow-sm'
          : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          active
            ? 'bg-white'
            : 'bg-slate-300 group-hover:bg-emerald-500 dark:bg-slate-600 dark:group-hover:bg-emerald-400'
        }`}
      />

      <span className="min-w-0 flex-1 truncate">{title}</span>
    </button>
  );

  const renderCategoryTools = (categoryId: CategoryId) => {
    switch (categoryId) {
      case 'csv':
        return CSV_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('csv-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'csv-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'json':
        return JSON_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('json-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'json-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'text':
        return TEXT_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('text-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'text-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'dev':
        return DEV_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('dev-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'dev-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'quick':
        return QUICK_UTILITY_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('quick-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'quick-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'converters':
        return CONVERTER_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('converter-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'converter-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'calculators':
        return CALCULATOR_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('calculator-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'calculator-tool',
                toolId: tool.id,
              }),
          ),
        );

      case 'time':
        return TIME_TOOL_ITEMS.map((tool) =>
          renderToolButton(
            tool.id,
            tool.title,
            isToolActive('time-tool', tool.id),
            () =>
              navigateAndClose({
                kind: 'time-tool',
                toolId: tool.id,
              }),
          ),
        );

      default:
        return null;
    }
  };

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-emerald-100 bg-white text-slate-800 select-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* Brand */}
      <div className="shrink-0 border-b border-slate-100 px-3.5 py-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateAndClose({ kind: 'home' })}
            aria-label="WORKBENCH home"
            className="group flex min-w-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-green-700 text-white shadow-md shadow-emerald-500/20">
              <span className="text-lg font-black tracking-tight">W</span>
            </span>

            <span className="min-w-0">
              <span className="block truncate text-sm font-black tracking-tight text-slate-900 dark:text-white">
                WORKBENCH
              </span>

              <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Local Productivity Hub
              </span>
            </span>
          </button>

          {onCloseMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobileDrawer}
              aria-label="Close navigation menu"
              title="Close menu"
              className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-2.5 py-3"
        aria-label="Main navigation"
      >
        <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400 dark:text-slate-500">
          Workspace
        </div>

        <button
          type="button"
          onClick={() => navigateAndClose({ kind: 'home' })}
          aria-current={route.kind === 'home' ? 'page' : undefined}
          className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            route.kind === 'home'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
              : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />

          <span className="flex-1 text-left">Home</span>

          {route.kind === 'home' && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-white"
            />
          )}
        </button>

        <div className="px-2 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400 dark:text-slate-500">
          Tools & Utilities
        </div>

        <div className="space-y-1">
          {MAIN_CATEGORIES.map((category) => {
            const style = CATEGORY_STYLES[category.id];
            const Icon = style.icon;
            const isOpen = expanded[category.id];
            const isActive = activeCategory === category.id;

            return (
              <div key={category.id} className="min-w-0">
                <div
                  className={`flex min-w-0 items-center rounded-xl transition-colors ${
                    isActive
                      ? style.active
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (category.expandable) {
                        setExpanded((previous) => ({
                          ...previous,
                          [category.id]: true,
                        }));
                      }

                      navigateAndClose(CATEGORY_ROUTES[category.id]);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-l-xl px-3 text-left text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
                  >
                    <span className={`shrink-0 ${style.color}`}>
                      <Icon
                        aria-hidden="true"
                        className="h-[17px] w-[17px]"
                      />
                    </span>

                    <span
                      className={`min-w-0 flex-1 truncate ${
                        isActive
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {category.title}
                    </span>

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400"
                      />
                    )}
                  </button>

                  {category.expandable && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(category.id)}
                      aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${category.title}`}
                      aria-expanded={isOpen}
                      className="mr-1.5 shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {category.expandable && isOpen && (
                  <div className="ml-[21px] mt-1 space-y-0.5 border-l border-slate-200 py-1 pl-2.5 dark:border-slate-700">
                    {renderCategoryTools(category.id)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Persistent controls */}
      <div className="shrink-0 space-y-2 border-t border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950">
        {/* Appearance */}
        <section
          aria-label="Appearance controls"
          className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Appearance
            </span>

            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              {themeMode === 'system'
                ? 'System'
                : themeMode === 'dark'
                  ? 'Dark'
                  : 'Light'}
            </span>
          </div>

          <div
            className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Theme mode"
          >
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const active = themeMode === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onChangeThemeMode(option.id)}
                  aria-label={`${option.label} theme`}
                  aria-pressed={active}
                  title={`${option.label} theme`}
                  className={`flex min-w-0 items-center justify-center gap-1.5 rounded-md px-1.5 py-1.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    active
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Zoom */}
        <section
          aria-label="Interface zoom controls"
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
            Interface zoom
          </span>

          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Zoom controls"
          >
            <button
              type="button"
              onClick={() =>
                onChangeZoomPercent(stepZoomPercent(zoomPercent, 'out'))
              }
              disabled={zoomPercent <= ZOOM_MIN_PERCENT}
              aria-label="Zoom out"
              title="Zoom out"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onChangeZoomPercent(ZOOM_DEFAULT_PERCENT)}
              aria-label={`Current zoom ${zoomPercent} percent. Reset to 100 percent`}
              title="Reset zoom"
              className="min-w-10 rounded-md px-1 py-1 font-mono text-[11px] font-bold tabular-nums text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {zoomPercent}%
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeZoomPercent(stepZoomPercent(zoomPercent, 'in'))
              }
              disabled={zoomPercent >= ZOOM_MAX_PERCENT}
              aria-label="Zoom in"
              title="Zoom in"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Settings */}
        <button
          type="button"
          onClick={() => navigateAndClose({ kind: 'settings' })}
          aria-current={route.kind === 'settings' ? 'page' : undefined}
          className={`flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            route.kind === 'settings'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />

          <span className="flex-1 text-left">Settings</span>

          <ChevronRight className="h-3.5 w-3.5 opacity-50" />
        </button>
      </div>
    </aside>
  );
}