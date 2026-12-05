import type { TFunction } from 'i18next';

import {
  ATTENDANCE_ALERTS_LABEL_ENTRIES,
  ATTENDANCE_BREAKDOWN_LABEL_ENTRIES,
  ATTENDANCE_CUSTOM_RANGE_LABEL_ENTRIES,
  ATTENDANCE_JOURNALS_LABEL_ENTRIES,
  ATTENDANCE_PERIOD_LABEL_ENTRIES,
  ATTENDANCE_SCOPE_LABEL_ENTRIES,
  ATTENDANCE_SUMMARY_LABEL_ENTRIES,
} from '@/features/admin/lib/attendancePageLabelsConfig';

function buildLabelsFromEntries<T extends readonly (readonly [string, string, string])[]>(
  t: TFunction,
  entries: T,
) {
  return Object.fromEntries(
    entries.map(([key, i18nKey, defaultValue]) => [key, t(i18nKey, defaultValue)]),
  ) as { [K in T[number][0]]: string };
}

export function buildAttendancePageLabels(t: TFunction) {
  return {
    period: buildLabelsFromEntries(t, ATTENDANCE_PERIOD_LABEL_ENTRIES),
    customRange: buildLabelsFromEntries(t, ATTENDANCE_CUSTOM_RANGE_LABEL_ENTRIES),
    summary: buildLabelsFromEntries(t, ATTENDANCE_SUMMARY_LABEL_ENTRIES),
    breakdown: buildLabelsFromEntries(t, ATTENDANCE_BREAKDOWN_LABEL_ENTRIES),
    alerts: buildLabelsFromEntries(t, ATTENDANCE_ALERTS_LABEL_ENTRIES),
    journals: buildLabelsFromEntries(t, ATTENDANCE_JOURNALS_LABEL_ENTRIES),
    scope: buildLabelsFromEntries(t, ATTENDANCE_SCOPE_LABEL_ENTRIES),
  };
}

export type AttendancePageLabels = ReturnType<typeof buildAttendancePageLabels>;
export type AttendanceSummaryLabels = AttendancePageLabels['summary'];
export type AttendanceBreakdownLabels = AttendancePageLabels['breakdown'];
export type AttendanceAlertsLabels = AttendancePageLabels['alerts'];
export type AttendanceJournalsLabels = AttendancePageLabels['journals'];
export type AttendanceScopeLabels = AttendancePageLabels['scope'];

export function formatAttendanceRate(rate: number | null | undefined): string {
  if (rate == null) {
    return '—';
  }
  return `${rate}%`;
}
