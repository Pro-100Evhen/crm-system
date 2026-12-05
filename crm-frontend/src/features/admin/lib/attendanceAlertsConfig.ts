import type { AttendanceAlertsLabels } from '@/features/admin/lib/attendancePageLabels';
import type {
  AttendanceAlertBase,
  AttendanceAnalyticsAlerts,
  AttendanceAnalyticsThresholds,
  AttendanceConsecutiveAlert,
  AttendanceSystematicLateAlert,
} from '@/types/attendanceAnalytics';

export type AttendanceAlertSectionKey =
  | 'consecutive_absent'
  | 'late_today'
  | 'consecutive_late'
  | 'systematic_late';

export interface AttendanceAlertSection {
  key: AttendanceAlertSectionKey;
  title: string;
  items: AttendanceAlertBase[] | AttendanceConsecutiveAlert[] | AttendanceSystematicLateAlert[];
  formatItem: (item: AttendanceAlertBase) => string;
}

function formatConsecutiveAbsent(
  item: AttendanceConsecutiveAlert,
  thresholds?: AttendanceAnalyticsThresholds,
) {
  const limit = thresholds ? `/${thresholds.consecutive_absent_count}` : '';
  return `${item.student_name} · ${item.group_name} (${item.consecutive_count}${limit})`;
}

function formatLateToday(item: AttendanceAlertBase) {
  return `${item.student_name} · ${item.group_name}`;
}

function formatConsecutiveLate(
  item: AttendanceConsecutiveAlert,
  thresholds?: AttendanceAnalyticsThresholds,
) {
  const limit = thresholds ? `/${thresholds.consecutive_late_count}` : '';
  return `${item.student_name} · ${item.group_name} (${item.consecutive_count}${limit})`;
}

function formatSystematicLate(
  item: AttendanceSystematicLateAlert,
  thresholds?: AttendanceAnalyticsThresholds,
) {
  const limit = thresholds ? `/${thresholds.systematic_late_threshold}` : '';
  return `${item.student_name} · ${item.group_name} (${item.late_count}${limit} за ${item.period_days} дн.)`;
}

export function buildAttendanceAlertSections(
  alerts: AttendanceAnalyticsAlerts | undefined,
  thresholds: AttendanceAnalyticsThresholds | undefined,
  labels: AttendanceAlertsLabels,
): AttendanceAlertSection[] {
  return [
    {
      key: 'consecutive_absent',
      title: labels.consecutiveAbsent,
      items: alerts?.consecutive_absent ?? [],
      formatItem: (item) => formatConsecutiveAbsent(item as AttendanceConsecutiveAlert, thresholds),
    },
    {
      key: 'late_today',
      title: labels.lateToday,
      items: alerts?.late_today ?? [],
      formatItem: formatLateToday,
    },
    {
      key: 'consecutive_late',
      title: labels.consecutiveLate,
      items: alerts?.consecutive_late ?? [],
      formatItem: (item) => formatConsecutiveLate(item as AttendanceConsecutiveAlert, thresholds),
    },
    {
      key: 'systematic_late',
      title: labels.systematicLate,
      items: alerts?.systematic_late ?? [],
      formatItem: (item) => formatSystematicLate(item as AttendanceSystematicLateAlert, thresholds),
    },
  ];
}

export function countAttendanceAlerts(sections: AttendanceAlertSection[]): number {
  return sections.reduce((sum, section) => sum + section.items.length, 0);
}
