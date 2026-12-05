import { DASHBOARD_CHART_TICK_DIVISIONS } from '@/features/admin/config/adminConstants';

export interface DashboardChartScale {
  maxValInChart: number;
  roundMaxValue: number;
  isAttendanceChart: boolean;
}

export function computeDashboardChartScale(
  filteredChart: number[],
  metricId: string,
): DashboardChartScale {
  const isAttendanceChart = metricId === 'attendance';
  const maxValInChart = isAttendanceChart ? 100 : Math.max(...filteredChart, 1);

  if (isAttendanceChart) {
    return { maxValInChart, roundMaxValue: 100, isAttendanceChart };
  }

  const maxValueLength = maxValInChart.toString().length;
  const divideBy =
    maxValueLength >= 5
      ? Math.pow(10, maxValueLength - 2)
      : maxValueLength === 4
        ? Math.pow(10, maxValueLength - 1)
        : Math.pow(10, maxValueLength) / 2;

  const roundMaxValue = Math.ceil(maxValInChart / divideBy) * divideBy;

  return { maxValInChart, roundMaxValue, isAttendanceChart };
}

export function getBarVisualScaleY(
  val: number,
  roundMaxValue: number,
  isAttendanceChart: boolean,
): number {
  if (isAttendanceChart || val <= 0 || roundMaxValue <= 0) {
    return 1;
  }

  const divisions = DASHBOARD_CHART_TICK_DIVISIONS;
  const barFraction = val / roundMaxValue;
  if (barFraction <= 0) {
    return 1;
  }

  for (let index = 0; index <= divisions; index += 1) {
    const tickVal = (roundMaxValue / divisions) * index;
    if (Math.round(tickVal) === val) {
      const lineFraction = tickVal / roundMaxValue;
      return lineFraction / barFraction;
    }
  }

  return 1;
}

export function formatChartTickLabel(tickVal: number, isAttendanceChart: boolean): string {
  return isAttendanceChart ? `${Math.round(tickVal)}%` : String(Math.round(tickVal));
}

export function chartTickFraction(tickIndex: number, roundMaxValue: number): number {
  const divisions = DASHBOARD_CHART_TICK_DIVISIONS;
  const tickVal = (roundMaxValue / divisions) * tickIndex;
  return roundMaxValue > 0 ? tickVal / roundMaxValue : 0;
}

export const DASHBOARD_CHART_TICK_COUNT = 5;
