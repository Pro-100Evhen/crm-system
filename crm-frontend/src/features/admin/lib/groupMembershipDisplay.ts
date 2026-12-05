import type { TFunction } from 'i18next';

export function groupMembershipCardClass(isCurrent: boolean): string {
  return isCurrent
    ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-800/70 dark:bg-emerald-950/25'
    : 'border-red-300 bg-red-50/80 dark:border-red-800/70 dark:bg-red-950/25';
}

export function groupMembershipBadgeClass(isCurrent: boolean): string {
  return isCurrent
    ? 'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
    : 'border-red-200 bg-red-100 text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300';
}

export function groupMembershipLabel(isCurrent: boolean, t: TFunction): string {
  return isCurrent
    ? t('GroupsTab.management.groupHistoryCurrent')
    : t('GroupsTab.management.groupHistoryPast');
}

export function formatGroupHistoryDate(value?: string | null): string {
  return value?.slice(0, 10) ?? '—';
}
