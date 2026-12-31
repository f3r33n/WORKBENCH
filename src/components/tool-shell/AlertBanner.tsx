import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
} from 'lucide-react';

// Shared Alert Banner Component

export type AlertVariant = 'error' | 'warning' | 'success' | 'info';

interface AlertBannerProps {
  variant: AlertVariant;
  title?: string;
  message: string;
  details?: string[];
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: React.ReactNode }
> = {
  error: {
    container:
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200',
    icon: <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />,
  },
  warning: {
    container:
      'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />,
  },
  success: {
    container:
      'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />,
  },
  info: {
    container:
      'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200',
    icon: <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />,
  },
};
export function AlertBanner({
  variant,
  title,
  message,
  details,
  className = '',
}: AlertBannerProps) {
  const style = VARIANT_STYLES[variant];

  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${style.container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{style.icon}</div>
        <div className="min-w-0 flex-1">
          {title && <div className="font-semibold">{title}</div>}
          <div>{message}</div>
          {details && details.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] opacity-90">
              {details.map((item, idx) => (
                <li key={`${item}-${idx}`}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
