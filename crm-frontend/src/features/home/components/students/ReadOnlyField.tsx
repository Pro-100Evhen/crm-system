import type { LucideIcon } from 'lucide-react';

import { textPrimary } from '@/styles/theme';

interface ReadOnlyFieldProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

export default function ReadOnlyField({ icon: Icon, label, value }: ReadOnlyFieldProps) {
  return (
    <div className='flex min-w-0 items-start gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-4 py-3'>
      <div className='mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-300'>
        <Icon size={16} aria-hidden />
      </div>
      <div className='min-w-0'>
        <p className='text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
          {label}
        </p>
        <p className={`mt-0.5 truncate text-sm font-medium ${textPrimary}`}>{value}</p>
      </div>
    </div>
  );
}
