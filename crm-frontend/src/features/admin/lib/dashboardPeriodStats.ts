export type DashboardMetricType = 'students' | 'groups' | 'revenue' | 'attendance';

export interface PeriodCardStats {
  students: { val: string; up: string };
  groups: { val: string; up: string };
  revenue: { val: string; up: string };
  attendance: { val: string; up: string };
}

export function getChartMetricValue(
  item: Record<string, unknown>,
  type: DashboardMetricType,
): number {
  switch (type) {
    case 'revenue':
      return Number(item.income ?? item.revenue ?? item.total ?? 0);
    case 'students':
      return Number(item.students ?? item.count ?? item.total_students ?? 0);
    case 'attendance':
      return Number(item.attendance ?? item.percent ?? 0);
    case 'groups':
      return Number(item.groups ?? item.count ?? 0);
    default:
      return 0;
  }
}

export function getFilteredChartIndices(chartLabels: string[], selectedMonths: string[]): number[] {
  return chartLabels
    .map((label, index) => (selectedMonths.includes(label) ? index : -1))
    .filter((index) => index >= 0);
}

export function getChartSeries(
  chartData: Array<Record<string, unknown>>,
  type: DashboardMetricType,
): number[] {
  if (!chartData.length) return [];
  return chartData.map((item) => getChartMetricValue(item, type));
}

function computeRevenuePeriodGrowth(
  chartData: Array<Record<string, unknown>>,
  indices: number[],
): number {
  const sorted = [...indices].sort((a, b) => a - b);
  const periodLength = sorted.length;
  if (periodLength === 0) return 0;

  const periodIncomes = sorted.map((index) => getChartMetricValue(chartData[index], 'revenue'));
  const periodTotal = periodIncomes.reduce((sum, value) => sum + value, 0);
  const firstIndex = sorted[0];

  const previousIndices = Array.from(
    { length: periodLength },
    (_, offset) => firstIndex - periodLength + offset,
  ).filter((index) => index >= 0);

  if (previousIndices.length === periodLength) {
    const previousTotal = previousIndices.reduce(
      (sum, index) => sum + getChartMetricValue(chartData[index], 'revenue'),
      0,
    );
    if (previousTotal > 0) {
      return ((periodTotal - previousTotal) / previousTotal) * 100;
    }
    return periodTotal > 0 ? 100 : 0;
  }

  if (periodLength === 1 && firstIndex > 0) {
    const previousMonth = getChartMetricValue(chartData[firstIndex - 1], 'revenue');
    if (previousMonth > 0) {
      return ((periodIncomes[0] - previousMonth) / previousMonth) * 100;
    }
    return periodIncomes[0] > 0 ? 100 : 0;
  }

  if (periodLength >= 2) {
    const mid = Math.floor(periodLength / 2);
    const firstHalf = periodIncomes.slice(0, mid).reduce((sum, value) => sum + value, 0);
    const secondHalf = periodIncomes.slice(mid).reduce((sum, value) => sum + value, 0);
    if (firstHalf > 0) {
      return ((secondHalf - firstHalf) / firstHalf) * 100;
    }
    return secondHalf > 0 ? 100 : 0;
  }

  return 0;
}

function formatPercentGrowth(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded >= 0 ? '+' : ''}${rounded}%`;
}

export function aggregatePeriodStats(
  chartData: Array<Record<string, unknown>>,
  chartLabels: string[],
  selectedMonths: string[],
): PeriodCardStats | null {
  const indices = getFilteredChartIndices(chartLabels, selectedMonths);
  const items = indices
    .map((index) => chartData[index])
    .filter((item): item is Record<string, unknown> => Boolean(item));

  if (items.length === 0) return null;

  const incomes = items.map((item) => getChartMetricValue(item, 'revenue'));
  const students = items.map((item) => getChartMetricValue(item, 'students'));
  const groups = items.map((item) => getChartMetricValue(item, 'groups'));
  const attendances = items.map((item) => getChartMetricValue(item, 'attendance'));

  const totalRevenue = incomes.reduce((sum, value) => sum + value, 0);
  const revenueGrowth = computeRevenuePeriodGrowth(chartData, indices);

  const studentsDelta = students[students.length - 1] - students[0];
  const groupsDelta = groups[groups.length - 1] - groups[0];
  const avgAttendance = Math.round(
    attendances.reduce((sum, value) => sum + value, 0) / attendances.length,
  );

  const formatDelta = (delta: number) => (delta >= 0 ? `+${delta}` : `${delta}`);

  return {
    students: {
      val: students[students.length - 1].toLocaleString(),
      up: formatDelta(studentsDelta),
    },
    groups: {
      val: groups[groups.length - 1].toLocaleString(),
      up: formatDelta(groupsDelta),
    },
    revenue: {
      val: `${totalRevenue.toLocaleString()} ₴`,
      up: formatPercentGrowth(revenueGrowth),
    },
    attendance: {
      val: `${avgAttendance}%`,
      up: 'Avg',
    },
  };
}
