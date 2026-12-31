import {
  ArrowRight,
  ArrowLeftRight,
  Braces,
  Calculator,
  Clock,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Percent,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';

import {
  MAIN_CATEGORIES,
  type AppRoute,
  type CategoryId,
} from '../../app/navigation';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

const CATEGORY_THEME: Record<
  CategoryId,
  {
    card: string;
    iconBox: string;
    icon: typeof FileSpreadsheet;
    accent: string;
    count: string;
  }
> = {
  csv: {
    card: 'border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white hover:border-emerald-400 dark:border-emerald-900/70 dark:from-emerald-950/40 dark:to-slate-900 dark:hover:border-emerald-700',
    iconBox: 'bg-emerald-500 text-white shadow-emerald-500/20',
    icon: FileSpreadsheet,
    accent: 'text-emerald-700 dark:text-emerald-300',
    count:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
  },
  json: {
    card: 'border-violet-200 bg-gradient-to-br from-violet-50/90 to-white hover:border-violet-400 dark:border-violet-900/70 dark:from-violet-950/40 dark:to-slate-900 dark:hover:border-violet-700',
    iconBox: 'bg-violet-500 text-white shadow-violet-500/20',
    icon: Braces,
    accent: 'text-violet-700 dark:text-violet-300',
    count:
      'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-300',
  },
  password: {
    card: 'border-sky-200 bg-gradient-to-br from-sky-50/90 to-white hover:border-sky-400 dark:border-sky-900/70 dark:from-sky-950/40 dark:to-slate-900 dark:hover:border-sky-700',
    iconBox: 'bg-sky-500 text-white shadow-sky-500/20',
    icon: KeyRound,
    accent: 'text-sky-700 dark:text-sky-300',
    count:
      'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300',
  },
  text: {
    card: 'border-amber-200 bg-gradient-to-br from-amber-50/90 to-white hover:border-amber-400 dark:border-amber-900/70 dark:from-amber-950/40 dark:to-slate-900 dark:hover:border-amber-700',
    iconBox: 'bg-amber-500 text-white shadow-amber-500/20',
    icon: FileText,
    accent: 'text-amber-700 dark:text-amber-300',
    count:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
  },
  dev: {
    card: 'border-teal-200 bg-gradient-to-br from-teal-50/90 to-white hover:border-teal-400 dark:border-teal-900/70 dark:from-teal-950/40 dark:to-slate-900 dark:hover:border-teal-700',
    iconBox: 'bg-teal-500 text-white shadow-teal-500/20',
    icon: Wrench,
    accent: 'text-teal-700 dark:text-teal-300',
    count:
      'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
  },
  quick: {
    card: 'border-orange-200 bg-gradient-to-br from-orange-50/90 to-white hover:border-orange-400 dark:border-orange-900/70 dark:from-orange-950/40 dark:to-slate-900 dark:hover:border-orange-700',
    iconBox: 'bg-orange-500 text-white shadow-orange-500/20',
    icon: Sparkles,
    accent: 'text-orange-700 dark:text-orange-300',
    count:
      'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-300',
  },
  converters: {
    card: 'border-cyan-200 bg-gradient-to-br from-cyan-50/90 to-white hover:border-cyan-400 dark:border-cyan-900/70 dark:from-cyan-950/40 dark:to-slate-900 dark:hover:border-cyan-700',
    iconBox: 'bg-cyan-600 text-white shadow-cyan-500/20',
    icon: ArrowLeftRight,
    accent: 'text-cyan-700 dark:text-cyan-300',
    count:
      'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-300',
  },
  calculator: {
    card: 'border-indigo-200 bg-gradient-to-br from-indigo-50/90 to-white hover:border-indigo-400 dark:border-indigo-900/70 dark:from-indigo-950/40 dark:to-slate-900 dark:hover:border-indigo-700',
    iconBox: 'bg-indigo-500 text-white shadow-indigo-500/20',
    icon: Calculator,
    accent: 'text-indigo-700 dark:text-indigo-300',
    count:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300',
  },
  calculators: {
    card: 'border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white hover:border-emerald-400 dark:border-emerald-900/70 dark:from-emerald-950/40 dark:to-slate-900 dark:hover:border-emerald-700',
    iconBox: 'bg-emerald-600 text-white shadow-emerald-500/20',
    icon: Percent,
    accent: 'text-emerald-700 dark:text-emerald-300',
    count:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
  },
  time: {
    card: 'border-sky-200 bg-gradient-to-br from-sky-50/90 to-white hover:border-sky-400 dark:border-sky-900/70 dark:from-sky-950/40 dark:to-slate-900 dark:hover:border-sky-700',
    iconBox: 'bg-sky-600 text-white shadow-sky-500/20',
    icon: Clock,
    accent: 'text-sky-700 dark:text-sky-300',
    count:
      'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300',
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

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-5 pb-3">
      {/* Welcome banner */}
      <section className="relative isolate overflow-hidden rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-600 via-emerald-600 to-green-700 px-4 py-5 text-white shadow-sm sm:px-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-12 -z-10 h-40 w-40 rounded-full border-[22px] border-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-24 -z-10 h-32 w-32 rounded-full bg-white/5 blur-2xl"
        />

        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" />
            PRIVATE BY DESIGN · LOCAL PROCESSING
          </div>

          <div className="mt-3 flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight sm:text-2xl">
              WORKBENCH
            </h1>
            <Sparkles
              aria-hidden="true"
              className="h-4 w-4 text-emerald-100"
            />
          </div>

          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-emerald-50 sm:text-[13px]">
            A privacy-focused productivity toolkit for Microsoft Edge. Work
            with CSV and JSON files, transform text and data, generate secure
            passwords, and use developer tools, converters, and calculators —
            all directly in your browser.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-white/90">
            <span className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1">
              10 Workspaces
            </span>
            <span className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1">
              Browser-based
            </span>
            <span className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1">
              No account required
            </span>
          </div>
        </div>
      </section>

      {/* Workspace section */}
      <section aria-labelledby="workspace-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="workspace-heading"
              className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Your Workspaces
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Choose a workspace to get started.
            </p>
          </div>

          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {MAIN_CATEGORIES.length} available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4">
          {MAIN_CATEGORIES.map((category) => {
            const theme = CATEGORY_THEME[category.id];
            const Icon = theme.icon;
            const toolCount = category.plannedTools.length;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onNavigate(CATEGORY_ROUTES[category.id])}
                aria-label={`Open ${category.title} workspace`}
                className={`group flex min-h-[164px] min-w-0 flex-col justify-between rounded-2xl border p-3.5 text-left shadow-sm transition-colors duration-150 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${theme.card}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${theme.iconBox}`}
                    >
                      <Icon
                        aria-hidden="true"
                        className="h-[19px] w-[19px]"
                      />
                    </div>

                    <span
                      className={`rounded-full px-2 py-1 text-[10px] font-bold tabular-nums ${theme.count}`}
                    >
                      {toolCount} {toolCount === 1 ? 'tool' : 'tools'}
                    </span>
                  </div>

                  <div className="mt-3">
                    <h3 className="truncate text-[13px] font-extrabold text-slate-900 dark:text-slate-100">
                      {category.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
                  <span
                    className={`min-w-0 truncate text-[11px] font-bold ${theme.accent}`}
                  >
                    {category.isReady ? 'Open workspace' : category.actionLabel}
                  </span>

                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-500 transition-colors group-hover:bg-white group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700 dark:group-hover:text-emerald-300">
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}