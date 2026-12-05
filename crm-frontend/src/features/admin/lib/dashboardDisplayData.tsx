import { ClipboardCheck, DollarSign, Layers, Users } from 'lucide-react';
import type { TFunction } from 'i18next';

import { ADMIN_ROUTES, DASHBOARD_PERIOD_BADGE } from '@/features/admin/config/adminConstants';
import type { PeriodCardStats } from '@/features/admin/lib/dashboardPeriodStats';
import { getChartSeries, getFilteredChartIndices } from '@/features/admin/lib/dashboardPeriodStats';
import type { ChartDataPoint } from '@/types/dashboard';

interface DashboardStatsShape {
  students?: { val: string; up: string };
  groups?: { val: string; up: string };
  revenue?: { val: string; up: string };
  attendance?: { val: string; up: string };
  chartData?: Array<Record<string, unknown>>;
}

interface BuildDashboardDisplayDataParams {
  stats: DashboardStatsShape | null;
  t: TFunction;
  chartLabels: string[];
  selectedMonths: string[];
  periodStats: PeriodCardStats | null;
  isFullPeriodSelected: boolean;
}

export function buildDashboardDisplayData({
  stats,
  t,
  chartLabels,
  selectedMonths,
  periodStats,
  isFullPeriodSelected,
}: BuildDashboardDisplayDataParams): ChartDataPoint[] {
  const chartData = stats?.chartData ?? [];
  const indices = getFilteredChartIndices(chartLabels, selectedMonths);

  const getFilteredChart = (type: 'students' | 'groups' | 'revenue' | 'attendance'): number[] => {
    const series = getChartSeries(chartData, type);
    if (series.length === 0) {
      return indices.map(() => 0);
    }
    return indices.map((index) => series[index] ?? 0);
  };

  const cardStats = periodStats ?? {
    students: stats?.students ?? { val: '0', up: '' },
    groups: stats?.groups ?? { val: '0', up: 'Live' },
    revenue: stats?.revenue ?? { val: '0 ₴', up: '0%' },
    attendance: stats?.attendance ?? { val: '0%', up: 'Avg' },
  };

  const periodBadge = isFullPeriodSelected ? '' : DASHBOARD_PERIOD_BADGE;

  return [
    {
      id: 'students',
      label: t('stats.studentsTotal'),
      value: cardStats.students.val,
      change: isFullPeriodSelected
        ? stats?.students?.up || cardStats.students.up
        : cardStats.students.up,
      color: 'from-blue-600 to-blue-700',
      icon: <Users size={18} />,
      chart: getFilteredChart('students'),
      link: ADMIN_ROUTES.groups,
    },
    {
      id: 'groups',
      label: t('stats.groups'),
      value: cardStats.groups.val,
      change: isFullPeriodSelected
        ? stats?.groups?.up || 'Live'
        : cardStats.groups.up || periodBadge,
      color: 'from-emerald-500 to-teal-600',
      icon: <Layers size={18} />,
      chart: getFilteredChart('groups'),
      link: ADMIN_ROUTES.groups,
    },
    {
      id: 'revenue',
      label: t('stats.revenue'),
      value: cardStats.revenue.val,
      change: cardStats.revenue.up || periodBadge,
      color: 'from-amber-500 to-orange-600',
      icon: <DollarSign size={18} />,
      chart: getFilteredChart('revenue'),
      link: ADMIN_ROUTES.profit,
    },
    {
      id: 'attendance',
      label: t('stats.attendance'),
      value: cardStats.attendance.val,
      change: cardStats.attendance.up || periodBadge,
      color: 'from-rose-500 to-red-600',
      icon: <ClipboardCheck size={18} />,
      chart: getFilteredChart('attendance'),
      link: ADMIN_ROUTES.attendance,
    },
  ];
}

export function getMetricValueSuffix(metricId: string): string {
  switch (metricId) {
    case 'attendance':
      return '%';
    case 'revenue':
      return ' ₴';
    case 'students':
      return ' уч.';
    case 'groups':
      return ' гр.';
    default:
      return '';
  }
}

export function formatMetricValue(metricId: string, value: number): string {
  return `${value.toLocaleString()}${getMetricValueSuffix(metricId)}`;
}
