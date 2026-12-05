import type { ActivityLog } from '@/types/activityLog';

export function getEventColor(event: string): string {
  switch (event) {
    case 'created':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/25';
    case 'updated':
      return 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/10 dark:border-amber-500/25';
    case 'deleted':
      return 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-500/10 dark:border-rose-500/25';
    default:
      return 'text-slate-600 bg-slate-100 border-slate-200 dark:text-[var(--color-text-muted)] dark:bg-[var(--color-surface-muted)] dark:border-[var(--color-border)]';
  }
}

export function formatSubjectType(type: string): string {
  return type.split('\\').pop() || type;
}

export function formatActivityLogDate(dateString: string): string {
  return new Date(dateString).toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Компактний формат для таблиці без горизонтального скролу */
export function formatActivityLogDateCompact(dateString: string): string {
  const date = new Date(dateString);
  const day = date.toLocaleString('uk-UA', { day: '2-digit', month: '2-digit' });
  const time = date.toLocaleString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

export function getCauserName(log: ActivityLog, systemActorLabel: string): string {
  const c = log.causer;
  if (!c) return systemActorLabel;
  const raw = c.name;
  if (typeof raw === 'string' && raw.trim() !== '') return raw.trim();
  return `User #${c.id}`;
}

export function getCauserInitials(log: ActivityLog, systemActorLabel: string): string {
  const name = getCauserName(log, systemActorLabel);
  if (name === systemActorLabel) return 'SY';
  return name.substring(0, 2).toUpperCase();
}

export function formatPropertyValue(value: unknown): string {
  if (value === null) return 'NULL';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
