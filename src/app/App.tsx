import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Home,
  Menu,
  Minus,
  Monitor,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';

import {
  loadSettings,
  saveSettings,
  stepZoomPercent,
} from '../core/common/settings';

import {
  DEFAULT_WORKBENCH_SETTINGS,
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  type ThemeMode,
  type WorkbenchSettings,
} from '../core/common/types';

import { SettingsPage } from '../components/layout/SettingsPage';
import { SidebarNav } from '../components/layout/SidebarNav';
import { HomePage } from '../components/layout/HomePage';

import {
  getCalculatorToolItem,
  getConverterToolItem,
  getCsvToolItem,
  getDevToolItem,
  getJsonToolItem,
  getQuickUtilityItem,
  getTextToolItem,
  getTimeToolItem,
  type AppRoute,
} from './navigation';

// Load feature workspaces only when their routes are opened.
const CalculatorTool = lazy(() =>
  import('../features/calculator/CalculatorTool').then((module) => ({
    default: module.CalculatorTool,
  })),
);

const CalculatorsHub = lazy(() =>
  import('../features/calculators/CalculatorsHub').then((module) => ({
    default: module.CalculatorsHub,
  })),
);

const CalculatorToolContainer = lazy(() =>
  import('../features/calculators/CalculatorToolContainer').then((module) => ({
    default: module.CalculatorToolContainer,
  })),
);

const ConverterToolContainer = lazy(() =>
  import('../features/converters/ConverterToolContainer').then((module) => ({
    default: module.ConverterToolContainer,
  })),
);

const CsvStudioHub = lazy(() =>
  import('../features/csv/CsvStudioHub').then((module) => ({
    default: module.CsvStudioHub,
  })),
);

const CsvToolContainer = lazy(() =>
  import('../features/csv/CsvToolContainer').then((module) => ({
    default: module.CsvToolContainer,
  })),
);

const DevStudioHub = lazy(() =>
  import('../features/dev/DevStudioHub').then((module) => ({
    default: module.DevStudioHub,
  })),
);

const QuickUtilitiesHub = lazy(() =>
  import('../features/quick/QuickUtilitiesHub').then((module) => ({
    default: module.QuickUtilitiesHub,
  })),
);

const ConvertersHub = lazy(() =>
  import('../features/converters/ConvertersHub').then((module) => ({
    default: module.ConvertersHub,
  })),
);

const DevToolContainer = lazy(() =>
  import('../features/dev/DevToolContainer').then((module) => ({
    default: module.DevToolContainer,
  })),
);

const JsonStudioHub = lazy(() =>
  import('../features/json/JsonStudioHub').then((module) => ({
    default: module.JsonStudioHub,
  })),
);

const JsonToolContainer = lazy(() =>
  import('../features/json/JsonToolContainer').then((module) => ({
    default: module.JsonToolContainer,
  })),
);

const PasswordGeneratorTool = lazy(() =>
  import('../features/password/PasswordGeneratorTool').then((module) => ({
    default: module.PasswordGeneratorTool,
  })),
);

const QuickUtilityContainer = lazy(() =>
  import('../features/quick/QuickUtilityContainer').then((module) => ({
    default: module.QuickUtilityContainer,
  })),
);

const TextStudioHub = lazy(() =>
  import('../features/text/TextStudioHub').then((module) => ({
    default: module.TextStudioHub,
  })),
);

const TextToolContainer = lazy(() =>
  import('../features/text/TextToolContainer').then((module) => ({
    default: module.TextToolContainer,
  })),
);

const TimeStudioHub = lazy(() =>
  import('../features/time/TimeStudioHub').then((module) => ({
    default: module.TimeStudioHub,
  })),
);

const TimeToolContainer = lazy(() =>
  import('../features/time/TimeToolContainer').then((module) => ({
    default: module.TimeToolContainer,
  })),
);

const SIDEBAR_DEFAULT_WIDTH = 232;
const SIDEBAR_MIN_WIDTH = 180;
const SIDEBAR_MAX_WIDTH = 320;

const NEXT_THEME_ORDER: Record<ThemeMode, ThemeMode> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

function WorkspaceLoadingFallback() {
  return (
    <div
      className="flex min-h-[180px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-100 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900"
      role="status"
      aria-live="polite"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-emerald-100 border-t-emerald-600 dark:border-slate-700 dark:border-t-emerald-400" />

      <div>
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          Loading workspace
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Preparing your tools...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ kind: 'home' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  const resizeStartRef = useRef<{
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);

  const [settings, setSettings] = useState<WorkbenchSettings>(
    DEFAULT_WORKBENCH_SETTINGS,
  );

  const settingsRef = useRef<WorkbenchSettings>(
    DEFAULT_WORKBENCH_SETTINGS,
  );

  // Prevent startup loading from overwriting a user change.
  const settingsChangedRef = useRef(false);

  // Load persisted settings once when the application starts.
  useEffect(() => {
    let cancelled = false;

    const initializeSettings = async () => {
      try {
        const loaded = await loadSettings();

        if (cancelled || settingsChangedRef.current) {
          return;
        }

        settingsRef.current = loaded;
        setSettings(loaded);
      } catch (error) {
        console.error('Unable to load WORKBENCH settings:', error);
      }
    };

    void initializeSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  // Apply Light / Dark / System theme globally.
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark =
        settings.themeMode === 'dark' ||
        (settings.themeMode === 'system' && media.matches);

      root.classList.toggle('dark', useDark);
      root.style.colorScheme = useDark ? 'dark' : 'light';
    };

    applyTheme();

    if (settings.themeMode === 'system') {
      media.addEventListener('change', applyTheme);

      return () => {
        media.removeEventListener('change', applyTheme);
      };
    }

    return undefined;
  }, [settings.themeMode]);

  // Close the mobile navigation drawer with Escape.
  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  // Central settings update handler.
  const handleUpdateSettings = async (next: WorkbenchSettings) => {
    const previous = settingsRef.current;

    settingsChangedRef.current = true;
    settingsRef.current = next;
    setSettings(next);

    try {
      await saveSettings(next);
    } catch (error) {
      console.error('Unable to save WORKBENCH settings:', error);

      // Restore the previous UI state if persistence fails.
      settingsRef.current = previous;
      setSettings(previous);

      throw error;
    }
  };

  // Update theme without overwriting other settings.
  const handleChangeThemeMode = (themeMode: ThemeMode) => {
    const next = {
      ...settingsRef.current,
      themeMode,
    };

    void handleUpdateSettings(next).catch(() => {
      // SettingsPage handles its own save feedback.
      // Sidebar controls have no separate error display.
    });
  };

  // Update zoom without overwriting other settings.
  const handleChangeZoomPercent = (zoomPercent: number) => {
    const next = {
      ...settingsRef.current,
      zoomPercent,
    };

    void handleUpdateSettings(next).catch(() => {
      // Avoid an unhandled promise rejection from sidebar controls.
    });
  };


  // Begin resizing the desktop sidebar.
  const handleSidebarPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();

    resizeStartRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: sidebarWidth,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizingSidebar(true);
  };

  // Update sidebar width while dragging.
  const handleSidebarPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const start = resizeStartRef.current;

    if (!start || start.pointerId !== event.pointerId) {
      return;
    }

    const difference = event.clientX - start.startX;
    const nextWidth = start.startWidth + difference;

    setSidebarWidth(
      Math.min(
        SIDEBAR_MAX_WIDTH,
        Math.max(SIDEBAR_MIN_WIDTH, nextWidth),
      ),
    );
  };

  // Finish resizing.
  const handleSidebarPointerUp = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (resizeStartRef.current?.pointerId !== event.pointerId) {
      return;
    }

    resizeStartRef.current = null;
    setIsResizingSidebar(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Reset sidebar width.
  const handleSidebarReset = () => {
    setSidebarWidth(SIDEBAR_DEFAULT_WIDTH);
  };

  // Keyboard support for the resize handle.
  const handleSidebarResizeKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    let nextWidth = sidebarWidth;

    switch (event.key) {
      case 'ArrowLeft':
        nextWidth -= 10;
        break;

      case 'ArrowRight':
        nextWidth += 10;
        break;

      case 'Home':
        nextWidth = SIDEBAR_MIN_WIDTH;
        break;

      case 'End':
        nextWidth = SIDEBAR_MAX_WIDTH;
        break;

      default:
        return;
    }

    event.preventDefault();

    setSidebarWidth(
      Math.min(
        SIDEBAR_MAX_WIDTH,
        Math.max(SIDEBAR_MIN_WIDTH, nextWidth),
      ),
    );
  };

  // Resolve the current page title for the narrow-screen header.
  const getHeaderTitle = (): string => {
    switch (route.kind) {
      case 'home':
        return 'WORKBENCH';

      case 'settings':
        return 'Settings';

      case 'csv-studio':
        return 'CSV Tools';

      case 'csv-tool':
        return getCsvToolItem(route.toolId).title;

      case 'json-studio':
        return 'JSON Tools';

      case 'json-tool':
        return getJsonToolItem(route.toolId).title;

      case 'password-generator':
        return 'Password Generator';

      case 'text-studio':
        return 'Text Tools';

      case 'text-tool':
        return getTextToolItem(route.toolId).title;

      case 'dev-studio':
        return 'Developer Utilities';

      case 'quick-studio':
        return 'Quick Utilities';

      case 'converter-studio':
        return 'Converters';

      case 'dev-tool':
        return getDevToolItem(route.toolId).title;

      case 'quick-tool':
        return getQuickUtilityItem(route.toolId).title;

      case 'converter-tool':
        return getConverterToolItem(route.toolId).title;

      case 'calculator':
        return 'Calculator';

      case 'calculators-hub':
        return 'Calculators';

      case 'calculator-tool':
        return getCalculatorToolItem(route.toolId).title;

      case 'time-studio':
        return 'Time Tools';

      case 'time-tool':
        return getTimeToolItem(route.toolId).title;
    }
  };

  const zoomFactor = settings.zoomPercent / 100;

  const ThemeIcon =
    settings.themeMode === 'dark'
      ? Moon
      : settings.themeMode === 'light'
        ? Sun
        : Monitor;

  return (
    <div
      className={`flex h-screen w-full overflow-hidden bg-[#F4FAF5] text-slate-800 dark:bg-slate-950 dark:text-slate-100 ${
        isResizingSidebar ? 'cursor-col-resize select-none' : ''
      }`}
      style={{
        zoom: zoomFactor,
        height: `${100 / zoomFactor}vh`,
      }}
    >
      {/* Persistent Desktop Sidebar */}
      <div
        className="relative hidden shrink-0 min-[720px]:flex"
        style={{
          width: `${sidebarWidth}px`,
          minWidth: `${sidebarWidth}px`,
        }}
      >
        <SidebarNav
          route={route}
          themeMode={settings.themeMode}
          zoomPercent={settings.zoomPercent}
          onChangeThemeMode={handleChangeThemeMode}
          onChangeZoomPercent={handleChangeZoomPercent}
          onNavigate={setRoute}
        />

        {/* Sidebar Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize navigation sidebar"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={SIDEBAR_MAX_WIDTH}
          aria-valuenow={sidebarWidth}
          aria-valuetext={`${sidebarWidth} pixels`}
          tabIndex={0}
          onPointerDown={handleSidebarPointerDown}
          onPointerMove={handleSidebarPointerMove}
          onPointerUp={handleSidebarPointerUp}
          onPointerCancel={handleSidebarPointerUp}
          onDoubleClick={handleSidebarReset}
          onKeyDown={handleSidebarResizeKeyDown}
          className={`group absolute right-0 top-0 z-30 h-full w-2 -translate-x-1/2 cursor-col-resize touch-none transition-colors ${
            isResizingSidebar
              ? 'bg-emerald-500'
              : 'bg-transparent hover:bg-emerald-400/70 focus-visible:bg-emerald-400/70 focus-visible:outline-none'
          }`}
          title="Drag to resize. Double-click to reset. Use arrow keys for precise resizing."
        >
          <span className="absolute left-1/2 top-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-300 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-slate-600" />
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex min-[720px]:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 cursor-pointer bg-slate-900/35 backdrop-blur-[1px]"
          />

          <aside
            id="workbench-mobile-navigation"
            aria-label="Mobile navigation"
            className="relative z-10 h-full w-[256px] max-w-[85vw] shadow-xl"
          >
            <SidebarNav
              route={route}
              themeMode={settings.themeMode}
              zoomPercent={settings.zoomPercent}
              onChangeThemeMode={handleChangeThemeMode}
              onChangeZoomPercent={handleChangeZoomPercent}
              onNavigate={setRoute}
              onCloseMobileDrawer={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Application Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact Mobile Header */}
        <header className="flex shrink-0 items-center justify-between gap-1.5 border-b border-emerald-100 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900 min-[720px]:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="workbench-mobile-navigation"
              className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-600 text-xs font-black text-white">
                W
              </div>

              <span className="truncate text-xs font-extrabold text-slate-900 dark:text-slate-100">
                {getHeaderTitle()}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() =>
                handleChangeThemeMode(NEXT_THEME_ORDER[settings.themeMode])
              }
              title={`Theme: ${settings.themeMode} (click to switch)`}
              aria-label={`Switch theme, current mode ${settings.themeMode}`}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ThemeIcon className="h-3.5 w-3.5" />
            </button>

            {/* Application Zoom Controls */}
            <div
              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800"
              role="group"
              aria-label="Application zoom"
            >
              <button
                type="button"
                onClick={() =>
                  handleChangeZoomPercent(
                    stepZoomPercent(settingsRef.current.zoomPercent, 'out'),
                  )
                }
                disabled={settings.zoomPercent <= ZOOM_MIN_PERCENT}
                aria-label="Zoom out"
                className="cursor-pointer rounded-lg p-1 text-slate-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Minus className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleChangeZoomPercent(ZOOM_DEFAULT_PERCENT)
                }
                title="Reset zoom to 100%"
                aria-label={`Current zoom ${settings.zoomPercent} percent. Reset zoom to 100 percent`}
                className="cursor-pointer px-1 font-mono text-[10px] font-bold text-slate-700 transition-colors hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
              >
                {settings.zoomPercent}%
              </button>

              <button
                type="button"
                onClick={() =>
                  handleChangeZoomPercent(
                    stepZoomPercent(settingsRef.current.zoomPercent, 'in'),
                  )
                }
                disabled={settings.zoomPercent >= ZOOM_MAX_PERCENT}
                aria-label="Zoom in"
                className="cursor-pointer rounded-lg p-1 text-slate-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Quick Home Navigation */}
            {route.kind !== 'home' && (
              <button
                type="button"
                onClick={() => {
                  setRoute({ kind: 'home' });
                  setMobileMenuOpen(false);
                }}
                aria-label="Go to Home"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
              >
                <Home className="h-3.5 w-3.5" />
                <span className="hidden min-[440px]:inline">Home</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Canvas */}
        <main className="min-h-0 flex-1 overflow-y-auto p-3.5 min-[720px]:p-5">
          <div className="mx-auto w-full max-w-4xl">
            <Suspense fallback={<WorkspaceLoadingFallback />}>
              {route.kind === 'home' && (
                <HomePage onNavigate={setRoute} />
              )}

              {route.kind === 'csv-studio' && (
                <CsvStudioHub onNavigate={setRoute} />
              )}

              {route.kind === 'csv-tool' && (
                <CsvToolContainer
                  toolId={route.toolId}
                  settings={settings}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'json-studio' && (
                <JsonStudioHub onNavigate={setRoute} />
              )}

              {route.kind === 'json-tool' && (
                <JsonToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'password-generator' && (
                <PasswordGeneratorTool onNavigate={setRoute} />
              )}

              {route.kind === 'text-studio' && (
                <TextStudioHub onNavigate={setRoute} />
              )}

              {route.kind === 'text-tool' && (
                <TextToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'dev-studio' && (
                <DevStudioHub onNavigate={setRoute} />
              )}

              {route.kind === 'quick-studio' && (
                <QuickUtilitiesHub onNavigate={setRoute} />
              )}

              {route.kind === 'converter-studio' && (
                <ConvertersHub onNavigate={setRoute} />
              )}

              {route.kind === 'dev-tool' && (
                <DevToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'quick-tool' && (
                <QuickUtilityContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'converter-tool' && (
                <ConverterToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'calculator' && (
                <CalculatorTool
                  defaultAngleUnit={settings.calculatorAngleUnit}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'calculators-hub' && (
                <CalculatorsHub onNavigate={setRoute} />
              )}

              {route.kind === 'calculator-tool' && (
                <CalculatorToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'time-studio' && (
                <TimeStudioHub onNavigate={setRoute} />
              )}

              {route.kind === 'time-tool' && (
                <TimeToolContainer
                  toolId={route.toolId}
                  onNavigate={setRoute}
                />
              )}

              {route.kind === 'settings' && (
                <SettingsPage
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}