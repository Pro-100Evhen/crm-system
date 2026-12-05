export type AttendancePeriod = 'month' | 'quarter' | 'year' | 'custom';

export interface AttendanceAnalyticsSummary {
  rate: number | null;
  attended: number;
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  previous_rate: number | null;
  change_percent: number | null;
  incomplete_journals: number;
}

export interface AttendanceAnalyticsSeriesPoint {
  key: string;
  label: string;
  rate: number | null;
  attended: number;
  total: number;
}

export interface AttendanceAlertBase {
  kind: string;
  student_id: number;
  student_name: string;
  group_id: number;
  group_name: string;
}

export interface AttendanceConsecutiveAlert extends AttendanceAlertBase {
  consecutive_count: number;
}

export interface AttendanceSystematicLateAlert extends AttendanceAlertBase {
  late_count: number;
  period_days: number;
}

export interface AttendanceAnalyticsAlerts {
  consecutive_absent: AttendanceConsecutiveAlert[];
  late_today: AttendanceAlertBase[];
  consecutive_late: AttendanceConsecutiveAlert[];
  systematic_late: AttendanceSystematicLateAlert[];
}

export interface AttendanceAnalyticsThresholds {
  consecutive_absent_count: number;
  consecutive_late_count: number;
  systematic_late_threshold: number;
  systematic_late_days: number;
}

export interface AttendanceGroupBreakdown {
  group_id: number;
  group_name: string;
  teacher_id: number | null;
  teacher_name: string | null;
  rate: number | null;
  present: number;
  late: number;
  absent: number;
  excused: number;
  incomplete_journals: number;
}

export interface AttendanceAnalyticsPayload {
  period: AttendancePeriod;
  from: string;
  to: string;
  filters: {
    group_id: number | null;
    teacher_id: number | null;
    course_id: number | null;
    scope_active: boolean;
  };
  summary: AttendanceAnalyticsSummary;
  series: AttendanceAnalyticsSeriesPoint[];
  alerts: AttendanceAnalyticsAlerts;
  thresholds: AttendanceAnalyticsThresholds;
  breakdown: {
    groups: AttendanceGroupBreakdown[];
  };
}

export interface AttendanceAnalyticsQueryParams {
  period: AttendancePeriod;
  from?: string;
  to?: string;
  anchor?: string;
  group_id?: number;
  teacher_id?: number;
  course_id?: number;
}
