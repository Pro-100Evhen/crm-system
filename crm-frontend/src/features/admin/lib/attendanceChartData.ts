import type { AttendanceAnalyticsSeriesPoint } from '@/types/attendanceAnalytics';

export interface AttendanceChartPoint {
  key: string;
  label: string;
  rate: number;
  attended: number;
  total: number;
}

export const ATTENDANCE_CHART_COLORS = {
  grid: 'var(--color-border)',
  tick: 'var(--color-text-muted)',
  rate: '#3b82f6',
};

export function mapAttendanceSeriesToChart(
  series: AttendanceAnalyticsSeriesPoint[],
): AttendanceChartPoint[] {
  return series
    .filter((point) => point.rate != null)
    .map((point) => ({
      key: point.key,
      label: point.label,
      rate: point.rate ?? 0,
      attended: point.attended,
      total: point.total,
    }));
}
