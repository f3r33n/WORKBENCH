
import { useRef } from 'react';
import { Calendar } from 'lucide-react';
import {
  formatYmdToDmy,
  parseFlexibleDateInput,
} from '../../../core/calculators';

interface HybridDateInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  hint?: string;
}

export function HybridDateInput({
  id,
  label,
  value,
  onChange,
  hint = 'Type DD/MM/YYYY or choose a date from the calendar',
}: HybridDateInputProps) {
  const pickerRef = useRef<HTMLInputElement | null>(null);

  const parsed = value.trim() === '' ? null : parseFlexibleDateInput(value);
  const syncedCalendarIso = parsed?.ok ? parsed.data.iso : '';

  const handleOpenPicker = () => {
    const input = pickerRef.current as
      | (HTMLInputElement & { showPicker?: () => void })
      | null;

    if (!input) return;

    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
        // Use the fallback below if the browser blocks showPicker.
      }
    }

    input.click();
  };

  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>

      <div className="flex min-w-0 items-stretch gap-2">
        {/* Keyboard date input */}
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="DD/MM/YYYY"
          className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
        />

        {/* Larger calendar button */}
        <button
          type="button"
          onClick={handleOpenPicker}
          title={`Choose ${label} from calendar`}
          aria-label={`Choose ${label} from calendar`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-100 active:scale-95 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900"
        >
          <Calendar className="h-5 w-5" />
        </button>

        {/* Hidden native calendar */}
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={syncedCalendarIso}
          onChange={(e) => {
            if (e.target.value) {
              onChange(formatYmdToDmy(e.target.value));
            }
          }}
          className="pointer-events-none absolute h-px w-px opacity-0"
        />
      </div>

      {hint && (
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}
