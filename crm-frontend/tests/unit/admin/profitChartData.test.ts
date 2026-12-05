import { describe, expect, it } from 'vitest';

import { computeChartYMax, mapProfitSeriesToChart } from '@/features/admin/lib/profitChartData';
import {
  buildProfitQueryParams,
  formatChangePercent,
  formatLocalDate,
  shiftProfitAnchor,
} from '@/utils/profitPeriod';

describe('admin/profitChartData', () => {
  it('maps series to chart points', () => {
    const result = mapProfitSeriesToChart([
      { key: '2026-06-01', label: '1 чер', revenue: 100, expenses: 50, profit: 50 },
      { key: '2026-06-02', label: '2 чер', revenue: 250, expenses: 80, profit: 170 },
    ]);

    expect(result).toEqual([
      { key: '2026-06-01', label: '1 чер', revenue: 100, expenses: 50, profit: 50 },
      { key: '2026-06-02', label: '2 чер', revenue: 250, expenses: 80, profit: 170 },
    ]);
  });

  it('computeChartYMax rounds up to a readable tick', () => {
    expect(computeChartYMax([0])).toBe(1000);
    expect(computeChartYMax([120, 450])).toBe(500);
    expect(computeChartYMax([1200, 4500])).toBe(5000);
  });
});

describe('utils/profitPeriod', () => {
  it('buildProfitQueryParams sends local date anchor for presets', () => {
    const anchor = new Date(2026, 5, 15);
    expect(buildProfitQueryParams('month', anchor)).toEqual({
      period: 'month',
      anchor: '2026-06-15',
    });
  });

  it('buildProfitQueryParams sends local dates for custom range', () => {
    const from = new Date(2026, 5, 1);
    const to = new Date(2026, 5, 30);
    expect(buildProfitQueryParams('custom', new Date(), { from, to })).toEqual({
      period: 'custom',
      from: '2026-06-01',
      to: '2026-06-30',
    });
  });

  it('formatLocalDate avoids UTC month shift', () => {
    const localJune = new Date(2026, 5, 1);
    expect(formatLocalDate(localJune)).toBe('2026-06-01');
  });

  it('shiftProfitAnchor moves by whole month', () => {
    const anchor = new Date(2026, 5, 15);
    const prev = shiftProfitAnchor('month', anchor, -1);
    expect(prev.getMonth()).toBe(4);
    expect(prev.getDate()).toBe(1);
  });

  it('formatChangePercent handles null and signed values', () => {
    expect(formatChangePercent(null)).toBe('—');
    expect(formatChangePercent(12.5)).toBe('+12.5%');
    expect(formatChangePercent(-3)).toBe('-3%');
  });
});
