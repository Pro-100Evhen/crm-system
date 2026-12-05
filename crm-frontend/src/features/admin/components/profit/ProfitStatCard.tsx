import type { ReactNode } from 'react';
import { cardPadding, muted, textPrimary } from '@/styles/theme';

interface ProfitStatCardProps {
  label: string;
  value: string;
  valueClass?: string;
  compact?: boolean;
  icon?: ReactNode;
}

export default function ProfitStatCard({
  label,
  value,
  valueClass = 'text-slate-900',
  compact = false,
  icon,
}: ProfitStatCardProps) {
  if (compact) {
    return (
      <div
        className={`rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3`}
      >
        <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>{label}</p>
        <p
          className={`mt-1 flex items-center gap-2 text-xl font-bold tabular-nums ${textPrimary} ${valueClass}`}
        >
          {icon}
          {value}
        </p>
      </div>
    );
  }

  return (
    <div className={`${cardPadding}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>{label}</p>
      <p
        className={`mt-2 flex items-center gap-2 text-3xl font-bold tabular-nums ${textPrimary} ${valueClass}`}
      >
        {icon}
        {value}
      </p>
    </div>
  );
}
