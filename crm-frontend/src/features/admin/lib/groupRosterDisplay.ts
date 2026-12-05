import type { TFunction } from 'i18next';

import type { GroupRosterPaymentStatus } from '@/types/groupManagement';

export function paymentStatusLabel(status: GroupRosterPaymentStatus, t: TFunction): string {
  switch (status) {
    case 'paid':
      return t('GroupsTab.management.paymentPaid');
    case 'overdue':
      return t('GroupsTab.management.paymentOverdue');
    default:
      return t('GroupsTab.management.paymentPending');
  }
}

export function paymentStatusClassName(status: GroupRosterPaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30';
    case 'overdue':
      return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30';
    default:
      return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30';
  }
}

export function attendanceBarClassName(rate: number | null): string {
  if (rate === null) return 'bg-slate-200 dark:bg-slate-700';
  if (rate >= 85) return 'bg-emerald-500';
  if (rate >= 60) return 'bg-amber-500';
  return 'bg-red-500';
}

export function attendanceStatusLabel(status: string, t: TFunction): string {
  switch (status) {
    case 'present':
      return t('GroupsTab.management.attendancePresent');
    case 'late':
      return t('GroupsTab.management.attendanceLate');
    case 'absent':
      return t('GroupsTab.management.attendanceAbsent');
    case 'excused':
      return t('GroupsTab.management.attendanceExcused');
    default:
      return status;
  }
}

export function attendanceStatusClassName(status: string): string {
  switch (status) {
    case 'present':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30';
    case 'late':
      return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30';
    case 'absent':
      return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-400/30';
  }
}

export function formatMoney(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    maximumFractionDigits: 0,
  }).format(amount);
}
