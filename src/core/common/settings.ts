
import {
  DEFAULT_WORKBENCH_SETTINGS,
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  ZOOM_STEPS,
  type ThemeMode,
  type WorkbenchSettings,
  type ExportDelimiter,
  type ExportLineEnding,
} from './types';

// Extension Settings Persistence
// Only non-sensitive application preferences are stored here.

const SETTINGS_STORAGE_KEY = 'workbench_settings_v1';

interface StorageAreaLike {
  get(keys: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove?(keys: string): Promise<void>;
}

function getExtensionStorage(): StorageAreaLike | null {
  const browserGlobal = globalThis as typeof globalThis & {
    chrome?: {
      storage?: {
        local?: StorageAreaLike;
      };
    };
  };

  const storage = browserGlobal.chrome?.storage?.local;

  if (
    storage &&
    typeof storage.get === 'function' &&
    typeof storage.set === 'function'
  ) {
    return storage;
  }

  return null;
}

function getLocalStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

// Normalize zoom values and enforce supported limits.
export function clampZoomPercent(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return ZOOM_DEFAULT_PERCENT;
  }

  return Math.min(
    ZOOM_MAX_PERCENT,
    Math.max(ZOOM_MIN_PERCENT, Math.round(raw)),
  );
}

// Move zoom through the supported steps.
export function stepZoomPercent(
  current: number,
  direction: 'in' | 'out',
): number {
  const normalized = clampZoomPercent(current);

  if (direction === 'in') {
    const next = ZOOM_STEPS.find((step) => step > normalized);
    return next ?? ZOOM_MAX_PERCENT;
  }

  for (let i = ZOOM_STEPS.length - 1; i >= 0; i -= 1) {
    const step = ZOOM_STEPS[i]!;

    if (step < normalized) {
      return step;
    }
  }

  return ZOOM_MIN_PERCENT;
}

function sanitizeThemeMode(raw: unknown): ThemeMode {
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }

  return DEFAULT_WORKBENCH_SETTINGS.themeMode;
}

function sanitizeDelimiter(raw: unknown): ExportDelimiter {
  if (
    raw === ',' ||
    raw === ';' ||
    raw === '\t' ||
    raw === '|'
  ) {
    return raw;
  }

  return DEFAULT_WORKBENCH_SETTINGS.defaultExportDelimiter;
}

function sanitizeLineEnding(raw: unknown): ExportLineEnding {
  if (raw === '\n' || raw === '\r\n') {
    return raw;
  }

  return DEFAULT_WORKBENCH_SETTINGS.defaultLineEnding;
}

// Validate and normalize all stored settings.
export function sanitizeLoadedSettings(raw: unknown): WorkbenchSettings {
  const saved = isRecord(raw) ? raw : {};

  return {
    themeMode: sanitizeThemeMode(saved.themeMode),

    zoomPercent: clampZoomPercent(saved.zoomPercent),

    defaultExportDelimiter: sanitizeDelimiter(
      saved.defaultExportDelimiter,
    ),

    defaultLineEnding: sanitizeLineEnding(
      saved.defaultLineEnding,
    ),

    warnOnFormulaInjection:
      typeof saved.warnOnFormulaInjection === 'boolean'
        ? saved.warnOnFormulaInjection
        : DEFAULT_WORKBENCH_SETTINGS.warnOnFormulaInjection,

    sanitizeFormulasOnExport:
      typeof saved.sanitizeFormulasOnExport === 'boolean'
        ? saved.sanitizeFormulasOnExport
        : DEFAULT_WORKBENCH_SETTINGS.sanitizeFormulasOnExport,

    includeUtf8BomOnExport:
      typeof saved.includeUtf8BomOnExport === 'boolean'
        ? saved.includeUtf8BomOnExport
        : DEFAULT_WORKBENCH_SETTINGS.includeUtf8BomOnExport,

    calculatorAngleUnit:
      saved.calculatorAngleUnit === 'rad' ? 'rad' : 'deg',
  };
}

// Load preferences from extension storage.
// localStorage is used only outside the extension environment.
export async function loadSettings(): Promise<WorkbenchSettings> {
  const storage = getExtensionStorage();

  if (storage) {
    const result = await storage.get(SETTINGS_STORAGE_KEY);
    const saved = result[SETTINGS_STORAGE_KEY];

    if (saved !== undefined) {
      return sanitizeLoadedSettings(saved);
    }

    return { ...DEFAULT_WORKBENCH_SETTINGS };
  }

  const localStorage = getLocalStorage();

  if (!localStorage) {
    return { ...DEFAULT_WORKBENCH_SETTINGS };
  }

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_WORKBENCH_SETTINGS };
    }

    return sanitizeLoadedSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_WORKBENCH_SETTINGS };
  }
}

// Persist preferences.
export async function saveSettings(
  settings: WorkbenchSettings,
): Promise<void> {
  const sanitized = sanitizeLoadedSettings(settings);
  const storage = getExtensionStorage();

  if (storage) {
    await storage.set({
      [SETTINGS_STORAGE_KEY]: sanitized,
    });

    return;
  }

  const localStorage = getLocalStorage();

  if (!localStorage) {
    throw new Error('No supported storage is available.');
  }

  localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify(sanitized),
  );
}

// Remove only WORKBENCH's saved preferences.
export async function clearStoredSettings(): Promise<void> {
  const storage = getExtensionStorage();

  if (storage) {
    if (typeof storage.remove === 'function') {
      await storage.remove(SETTINGS_STORAGE_KEY);
    } else {
      await storage.set({
        [SETTINGS_STORAGE_KEY]: {
          ...DEFAULT_WORKBENCH_SETTINGS,
        },
      });
    }

    return;
  }

  const localStorage = getLocalStorage();

  if (!localStorage) {
    throw new Error('No supported storage is available.');
  }

  localStorage.removeItem(SETTINGS_STORAGE_KEY);
}
