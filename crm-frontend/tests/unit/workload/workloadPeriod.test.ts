import { describe, expect, it } from 'vitest';
import { formatUah, workloadPeriodBounds } from '@/utils/workloadPeriod';

describe('workload/workloadPeriod', () => {
  it('workloadPeriodBounds returns month range', () => {
    const anchor = new Date('2026-06-15T12:00:00.000Z');
    const { from, to } = workloadPeriodBounds('month', anchor);
    expect(new Date(from).getMonth()).toBe(anchor.getMonth());
    expect(new Date(to).getTime()).toBeGreaterThan(new Date(from).getTime());
  });

  it('workloadPeriodBounds returns week range starting Monday', () => {
    const anchor = new Date('2026-06-15T12:00:00.000Z'); // Monday
    const { from, to } = workloadPeriodBounds('week', anchor);
    expect(new Date(from).getDay()).toBe(1);
    expect(new Date(to).getTime()).toBeGreaterThan(new Date(from).getTime());
  });

  it('formatUah formats Ukrainian hryvnia', () => {
    const formatted = formatUah(1500);
    expect(formatted).toContain('1');
    expect(formatted).toMatch(/₴|UAH/);
  });
});
