import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  Check,
  Coffee,
  ExternalLink,
  GitBranch,
  HardDrive,
  Info,
  Lightbulb,
  LockKeyhole,
  Mail,
  Minus,
  Monitor,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Scale,
  Settings2,
  Shield,
  Star,
  Sun,
  ZoomIn,
  type LucideIcon,
} from 'lucide-react';

import { WORKBENCH_APP_INFO } from '../../core/common/appInfo';
import { stepZoomPercent } from '../../core/common/settings';

import {
  DEFAULT_WORKBENCH_SETTINGS,
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  type ThemeMode,
  type WorkbenchSettings,
} from '../../core/common/types';

interface SettingsPageProps {
  settings: WorkbenchSettings;
  onUpdateSettings: (next: WorkbenchSettings) => Promise<void>;
}

interface ResourceCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  iconColor: string;
  href?: string;
  comingSoon?: boolean;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright and clean',
    icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Comfortable in low light',
    icon: Moon,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Follow your device',
    icon: Monitor,
  },
];

const PROJECT_LINKS: ResourceCardProps[] = [
  {
    title: 'GitHub Repository',
    description: 'Explore the project and its source code.',
    icon: GitBranch,
    color:
      'border-slate-300 bg-slate-100 hover:border-slate-400 hover:bg-slate-200/80 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-500 dark:hover:bg-slate-800',
    iconColor:
      'bg-white text-slate-800 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600',
    href: 'https://github.com/f3r33n/WORKBENCH',
  },
  {
    title: 'Privacy Policy',
    description: 'Understand how WORKBENCH handles your data.',
    icon: LockKeyhole,
    color:
      'border-emerald-300 bg-emerald-50 hover:border-emerald-400 hover:bg-emerald-100/80 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:hover:border-emerald-700',
    iconColor:
      'bg-white text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-900 dark:text-emerald-300 dark:ring-emerald-800',
    href: 'https://github.com/f3r33n/WORKBENCH/blob/main/PRIVACY.md',
  },
  {
    title: 'Licence',
    description: 'Read the terms governing use of this project.',
    icon: Scale,
    color:
      'border-violet-300 bg-violet-50 hover:border-violet-400 hover:bg-violet-100/80 dark:border-violet-900/70 dark:bg-violet-950/40 dark:hover:border-violet-700',
    iconColor:
      'bg-white text-violet-700 ring-1 ring-violet-200 dark:bg-violet-900 dark:text-violet-300 dark:ring-violet-800',
    href: 'https://github.com/f3r33n/WORKBENCH/blob/main/LICENSE',
  },
];

const SUPPORT_LINKS: ResourceCardProps[] = [
  {
    title: 'Report a Bug',
    description: 'Found something broken? Let me know.',
    icon: Bug,
    color:
      'border-rose-300 bg-rose-50 hover:border-rose-400 hover:bg-rose-100/80 dark:border-rose-900/70 dark:bg-rose-950/40 dark:hover:border-rose-700',
    iconColor:
      'bg-white text-rose-700 ring-1 ring-rose-200 dark:bg-rose-900 dark:text-rose-300 dark:ring-rose-800',
    href: 'https://github.com/f3r33n/WORKBENCH/issues/new',
  },
  {
    title: 'Request a Feature',
    description: 'Suggest a tool or improvement.',
    icon: Lightbulb,
    color:
      'border-amber-300 bg-amber-50 hover:border-amber-400 hover:bg-amber-100/80 dark:border-amber-900/70 dark:bg-amber-950/40 dark:hover:border-amber-700',
    iconColor:
      'bg-white text-amber-700 ring-1 ring-amber-200 dark:bg-amber-900 dark:text-amber-300 dark:ring-amber-800',
    href: 'https://github.com/f3r33n/WORKBENCH/issues/new',
  },
  {
    title: 'Contact Developer',
    description: 'Get in touch with the developer for questions, feedback or support.',
    icon: Mail,
    color:
      'border-sky-300 bg-sky-50 dark:border-sky-900/70 dark:bg-sky-950/40',
    iconColor:
      'bg-white text-sky-700 ring-1 ring-sky-200 dark:bg-sky-900 dark:text-sky-300 dark:ring-sky-800',
    href: 'https://github.com/f3r33n/WORKBENCH/blob/main/PRIVACY.md',
  },
  {
    title: 'Rate WORKBENCH',
    description: 'Share your feedback on the Edge Add-ons Store.',
    icon: Star,
    color:
      'border-indigo-300 bg-indigo-50 dark:border-indigo-900/70 dark:bg-indigo-950/40',
    iconColor:
      'bg-white text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-900 dark:text-indigo-300 dark:ring-indigo-800',
    comingSoon: true,
  },
  {
    title: 'Buy Me a Coffee',
    description: 'Support independent development and help WORKBENCH grow.',
    icon: Coffee,
    color:
      'border-orange-300 bg-orange-50 dark:border-orange-900/70 dark:bg-orange-950/40',
    iconColor:
      'bg-white text-orange-700 ring-1 ring-orange-200 dark:bg-orange-900 dark:text-orange-300 dark:ring-orange-800',
    href: 'https://buymeacoffee.com/workbenchtools',
    },
];

function ResourceCard({
  title,
  description,
  icon: Icon,
  color,
  iconColor,
  href,
  comingSoon = false,
}: ResourceCardProps) {
  const content = (
    <>
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconColor}`}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h3>

            {comingSoon && (
              <span className="rounded-full border border-slate-300/70 bg-white/70 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Coming soon
              </span>
            )}
          </div>

          <p className="mt-1 text-[10px] leading-relaxed text-slate-700 dark:text-slate-300">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-slate-300/70 pt-2 dark:border-slate-700/80">
        <span
          className={`text-[10px] font-bold ${
            comingSoon
              ? 'text-slate-500 dark:text-slate-400'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          {comingSoon ? 'Not available yet' : 'Open link'}
        </span>

        {comingSoon ? (
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
        ) : (
          <ExternalLink className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
        )}
      </div>
    </>
  );

  const className = `group flex min-h-[105px] flex-col justify-between rounded-xl border p-3 shadow-sm transition-colors ${
    comingSoon ? 'opacity-85' : 'hover:shadow-md'
  } ${color}`;

  if (!href) {
    return (
      <div aria-disabled="true" className={className}>
        {content}
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950`}
    >
      {content}
    </a>
  );
}

export function SettingsPage({
  settings,
  onUpdateSettings,
}: SettingsPageProps) {
  const [feedback, setFeedback] = useState<'saved' |  null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!feedback) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 2200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [feedback]);

  const applyChange = async (patch: Partial<WorkbenchSettings>) => {
    if (isSaving) {
      return;
    }

    const next = {
      ...settings,
      ...patch,
    };

    setIsSaving(true);
    setErrorMessage(null);
    setFeedback(null);

    try {
      await onUpdateSettings(next);
      setFeedback('saved');
    } catch (error) {
      console.error('Unable to save settings:', error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to save your preferences. Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };



  const resetAppearance = () => {
    void applyChange({
      themeMode: DEFAULT_WORKBENCH_SETTINGS.themeMode,
      zoomPercent: ZOOM_DEFAULT_PERCENT,
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 pb-5">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <Settings2 className="h-4 w-4" />
          </div>

          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Settings
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Preferences and project information
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {feedback === 'saved' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
              <Check className="h-3 w-3" />
              Changes saved
            </span>
          )}



          {isSaving && (
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Saving...
            </span>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Appearance */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <Palette className="h-4 w-4" />
            </div>

            <div>
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Appearance
              </h2>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Customize how WORKBENCH looks and feels.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={resetAppearance}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        <div className="space-y-3 p-3">
          {/* Theme */}
          <div>
            <div className="mb-2">
              <h3 className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                Theme
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Choose how the interface looks.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = settings.themeMode === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isSaving}
                    aria-pressed={active}
                    onClick={() => void applyChange({ themeMode: option.id })}
                    className={`relative flex min-w-0 items-center gap-2 rounded-lg border px-2 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-200 dark:border-emerald-700 dark:bg-emerald-950/50 dark:ring-emerald-900'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        active
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                          : 'bg-white text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-bold ${
                          active
                            ? 'text-emerald-900 dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {option.label}
                      </div>

                      <div className="mt-0.5 text-[9px] leading-tight text-slate-500 dark:text-slate-400">
                        {option.description}
                      </div>
                    </div>

                    {active && (
                      <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="h-2 w-2" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zoom */}
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-400">
                <ZoomIn className="h-3.5 w-3.5" />
              </div>

              <div>
                <h3 className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                  Application Zoom
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Adjust the interface size across WORKBENCH.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={
                  isSaving || settings.zoomPercent <= ZOOM_MIN_PERCENT
                }
                onClick={() =>
                  void applyChange({
                    zoomPercent: stepZoomPercent(settings.zoomPercent, 'out'),
                  })
                }
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <div className="min-w-0 text-center">
                <div className="font-mono text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {settings.zoomPercent}%
                </div>
                <div className="text-[9px] text-slate-500 dark:text-slate-400">
                  {ZOOM_MIN_PERCENT}% – {ZOOM_MAX_PERCENT}%
                </div>
              </div>

              <button
                type="button"
                aria-label="Zoom in"
                disabled={
                  isSaving || settings.zoomPercent >= ZOOM_MAX_PERCENT
                }
                onClick={() =>
                  void applyChange({
                    zoomPercent: stepZoomPercent(settings.zoomPercent, 'in'),
                  })
                }
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={
                isSaving || settings.zoomPercent === ZOOM_DEFAULT_PERCENT
              }
              onClick={() =>
                void applyChange({ zoomPercent: ZOOM_DEFAULT_PERCENT })
              }
              className="mt-1.5 w-full rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950"
            >
              Reset zoom to 100%
            </button>
          </div>
        </div>
      </section>

      {/* Explore WORKBENCH */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Explore WORKBENCH
          </h2>
          <p className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
            Project information, documentation and important links.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
          {PROJECT_LINKS.map((link) => (
            <ResourceCard key={link.title} {...link} />
          ))}
        </div>
      </section>

      {/* Support and feedback */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Support & Feedback
          </h2>
          <p className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
            Help improve WORKBENCH or show your support.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
          {SUPPORT_LINKS.map((link) => (
            <ResourceCard key={link.title} {...link} />
          ))}
        </div>
      </section>

      {/* Data and privacy */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-emerald-100 bg-emerald-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-emerald-950/30">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
            <Shield className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Data & Privacy
            </h2>
            <p className="text-[10px] text-slate-600 dark:text-slate-400">
              Understand how your preferences are stored.
            </p>
          </div>
        </div>

        <div className="space-y-3 p-3">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="mb-1 flex items-center gap-2">
              <HardDrive className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                Local preference storage
              </span>
            </div>

            <p className="text-[10px] leading-relaxed text-emerald-900/90 dark:text-emerald-200/80">
              Your WORKBENCH preferences are saved in this browser's
              extension storage. Clearing these preferences restores
              their defaults. It does not delete your personal files
              or unrelated browser data.
            </p>
          </div>
        </div>
      </section>

      {/* About WORKBENCH — intentionally last */}
      <section className="overflow-hidden rounded-xl border border-sky-200 bg-sky-50/80 shadow-sm dark:border-sky-900/70 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-sky-200/80 px-3 py-2.5 dark:border-sky-900/70">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950 dark:text-sky-400 dark:ring-sky-900">
            <Info className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              About WORKBENCH
            </h2>
            <p className="text-[10px] text-slate-600 dark:text-slate-400">
              A little about this project.
            </p>
          </div>
        </div>

        <div className="flex items-start justify-between gap-3 p-3">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              {WORKBENCH_APP_INFO.name}
            </h3>

            <p className="mt-1 text-[10px] leading-relaxed text-slate-700 dark:text-slate-300">
              {WORKBENCH_APP_INFO.description}
            </p>

            <p className="mt-3 text-[9px] font-medium text-slate-500 dark:text-slate-500">
              WORKBENCH · Your tools, your workspace.
            </p>
          </div>

          <span className="shrink-0 rounded-md border border-emerald-200 bg-white px-2 py-1 font-mono text-[10px] font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            v{WORKBENCH_APP_INFO.version}
          </span>
        </div>
      </section>
    </div>
  );
}
