import { describe, expect, it } from 'vitest';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';

describe('hooks/queryKeys', () => {
  it('adminKeys builds stable cache keys', () => {
    expect(adminKeys.stats()).toEqual(['admin', 'stats']);
    expect(adminKeys.logs(2)).toEqual(['admin', 'logs', 2]);
    expect(adminKeys.profit({ period: 'month', anchor: '2026-06-01' })).toEqual([
      'admin',
      'profit',
      { period: 'month', anchor: '2026-06-01' },
    ]);
  });

  it('scheduleKeys includes filters in lesson key', () => {
    const filters = { group_id: 3, from: '2026-01-01' };
    expect(scheduleKeys.lessons(filters)).toEqual(['schedule', 'lessons', filters]);
    expect(scheduleKeys.workload('week', '2026-06-01', 5)).toEqual([
      'schedule',
      'workload',
      'week',
      '2026-06-01',
      5,
    ]);
  });
});
