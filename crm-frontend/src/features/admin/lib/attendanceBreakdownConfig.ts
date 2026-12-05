import { formatAttendanceRate } from '@/features/admin/lib/attendancePageLabels';
import type { AttendanceBreakdownLabels } from '@/features/admin/lib/attendancePageLabels';
import type { AttendanceGroupBreakdown } from '@/types/attendanceAnalytics';

export type AttendanceBreakdownColumnKey =
  | 'rate'
  | 'present'
  | 'late'
  | 'absent'
  | 'excused'
  | 'incomplete';

export interface AttendanceBreakdownColumn {
  key: AttendanceBreakdownColumnKey;
  label: (labels: AttendanceBreakdownLabels) => string;
  value: (group: AttendanceGroupBreakdown) => string | number;
  className?: string;
}

export const ATTENDANCE_BREAKDOWN_COLUMNS: AttendanceBreakdownColumn[] = [
  {
    key: 'rate',
    label: (labels) => labels.rate,
    value: (group) => formatAttendanceRate(group.rate),
    className: 'tabular-nums font-semibold',
  },
  {
    key: 'present',
    label: (labels) => labels.present,
    value: (group) => group.present,
    className: 'tabular-nums',
  },
  {
    key: 'late',
    label: (labels) => labels.late,
    value: (group) => group.late,
    className: 'tabular-nums',
  },
  {
    key: 'absent',
    label: (labels) => labels.absent,
    value: (group) => group.absent,
    className: 'tabular-nums',
  },
  {
    key: 'excused',
    label: (labels) => labels.excused,
    value: (group) => group.excused,
    className: 'tabular-nums',
  },
  {
    key: 'incomplete',
    label: (labels) => labels.incomplete,
    value: (group) => group.incomplete_journals,
    className: 'tabular-nums text-amber-600',
  },
];

export function getBreakdownRowClass(isActive: boolean): string {
  if (isActive) {
    return 'border-b border-[var(--color-border)]/60 transition-colors bg-blue-500/10';
  }
  return 'border-b border-[var(--color-border)]/60 transition-colors hover:bg-[var(--color-hover-surface)]';
}
