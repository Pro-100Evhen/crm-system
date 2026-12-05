import type { TFunction } from 'i18next';
import type { GroupStatus } from '@/types/admin';

const GROUP_STATUS_CLASS: Record<GroupStatus, string> = {
  active:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  pending:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  finished:
    'bg-slate-100 text-slate-500 border-slate-200 dark:bg-[var(--color-surface-muted)] dark:text-[var(--color-text-muted)] dark:border-[var(--color-border)]',
};

export function groupStatusClassName(status: GroupStatus): string {
  return (
    GROUP_STATUS_CLASS[status] ??
    'bg-slate-100 text-slate-500 border-slate-200 dark:bg-[var(--color-surface-muted)] dark:text-[var(--color-text-muted)] dark:border-[var(--color-border)]'
  );
}

export function groupStatusLabel(status: GroupStatus, t: TFunction): string {
  const key = `TeachersTab.status.${status}` as const;
  return t(key, status);
}

const GROUP_ACCENT_COLORS: Record<GroupStatus, string> = {
  active: '#10B981',
  pending: '#F59E0B',
  finished: '#64748B',
};

export function resolveGroupAccentColor(status: GroupStatus): string {
  return GROUP_ACCENT_COLORS[status] ?? '#3B82F6';
}

/** Ініціали з повного імені (макс. 2 символи). */
export function initialsFromName(name: string, maxParts = 2): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxParts)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
