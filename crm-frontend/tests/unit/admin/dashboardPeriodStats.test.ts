import { describe, expect, it } from 'vitest';
import {
  aggregatePeriodStats,
  getChartMetricValue,
  getChartSeries,
  getFilteredChartIndices,
} from '@/features/admin/lib/dashboardPeriodStats';

describe('admin/dashboardPeriodStats', () => {
  const chartData = [
    { students: 10, groups: 2, income: 1000, attendance: 80 },
    { students: 12, groups: 3, income: 1200, attendance: 85 },
    { students: 15, groups: 3, income: 900, attendance: 90 },
  ];
  const labels = ['Січ', 'Лют', 'Бер'];

  it('getChartMetricValue reads revenue aliases', () => {
    expect(getChartMetricValue({ income: 500 }, 'revenue')).toBe(500);
    expect(getChartMetricValue({ revenue: 300 }, 'revenue')).toBe(300);
  });

  it('getFilteredChartIndices filters by selected labels', () => {
    expect(getFilteredChartIndices(labels, ['Лют', 'Бер'])).toEqual([1, 2]);
  });

  it('getChartSeries builds numeric series', () => {
    expect(getChartSeries(chartData, 'students')).toEqual([10, 12, 15]);
  });

  it('aggregatePeriodStats computes card values for selected months', () => {
    const result = aggregatePeriodStats(chartData, labels, ['Лют', 'Бер']);
    expect(result).not.toBeNull();
    expect(result!.students.val).toBe('15');
    expect(result!.groups.val).toBe('3');
    expect(result!.revenue.val).toContain('₴');
    expect(result!.attendance.val).toMatch(/%$/);
  });

  it('aggregatePeriodStats returns null when no matching months', () => {
    expect(aggregatePeriodStats(chartData, labels, ['Кві'])).toBeNull();
  });
});
