import type { ProfitAnalyticsSeriesPoint } from '@/types/profitAnalytics';

export const PROFIT_CHART_COLORS = {
  revenue: '#f59e0b',
  expenses: '#f43f5e',
  grid: '#e2e8f0',
  tick: '#64748b',
} as const;

export interface ProfitChartPoint {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export function mapProfitSeriesToChart(series: ProfitAnalyticsSeriesPoint[]): ProfitChartPoint[] {
  return series.map((point) => ({
    key: point.key,
    label: point.label,
    revenue: point.revenue,
    expenses: point.expenses,
    profit: point.profit,
  }));
}

export function computeChartYMax(values: number[]): number {
  const max = Math.max(0, ...values);
  if (max === 0) {
    return 1000;
  }
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / magnitude) * magnitude;
}
