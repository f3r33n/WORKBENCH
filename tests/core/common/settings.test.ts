import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clampZoomPercent,
  clearStoredSettings,
  loadSettings,
  saveSettings,
  stepZoomPercent,
} from '../../../src/core/common/settings';
import {
  DEFAULT_WORKBENCH_SETTINGS,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
} from '../../../src/core/common/types';

describe('Settings, Zoom, and Theme Persistence Helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('clamps and steps zoom percentages cleanly within 75% to 150%', () => {
    expect(clampZoomPercent(50)).toBe(ZOOM_MIN_PERCENT);
    expect(clampZoomPercent(200)).toBe(ZOOM_MAX_PERCENT);
    expect(clampZoomPercent(Number.NaN)).toBe(100);
    expect(clampZoomPercent('bad')).toBe(100);

    expect(stepZoomPercent(100, 'in')).toBe(110);
    expect(stepZoomPercent(100, 'out')).toBe(90);
    expect(stepZoomPercent(ZOOM_MAX_PERCENT, 'in')).toBe(ZOOM_MAX_PERCENT);
    expect(stepZoomPercent(ZOOM_MIN_PERCENT, 'out')).toBe(ZOOM_MIN_PERCENT);
  });

  it('persists, sanitizes, and clears stored preferences via localStorage fallback', async () => {
    const store = new Map<string, string>();

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    });

    await saveSettings({
      ...DEFAULT_WORKBENCH_SETTINGS,
      themeMode: 'dark',
      zoomPercent: 120,
      calculatorAngleUnit: 'rad',
    });

    const loaded = await loadSettings();
    expect(loaded.themeMode).toBe('dark');
    expect(loaded.zoomPercent).toBe(120);
    expect(loaded.calculatorAngleUnit).toBe('rad');

    await clearStoredSettings();
    const afterClear = await loadSettings();
    expect(afterClear).toEqual(DEFAULT_WORKBENCH_SETTINGS);
  });
});
