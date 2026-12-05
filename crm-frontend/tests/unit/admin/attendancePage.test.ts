import { describe, expect, it } from 'vitest';

import { countAttendanceAlerts } from '@/features/admin/lib/attendanceAlertsConfig';
import { buildAttendanceAnalyticsQueryKey } from '@/features/admin/lib/attendanceAnalyticsQuery';
import { mapAttendanceSeriesToChart } from '@/features/admin/lib/attendanceChartData';
import {
  buildJournalFillLabel,
  getJournalFillState,
} from '@/features/admin/lib/attendanceJournalsConfig';
import { formatAttendanceRate } from '@/features/admin/lib/attendancePageLabels';

describe('admin/attendanceAnalyticsQuery', () => {
  it('builds cache key with period and scope filters', () => {
    expect(
      buildAttendanceAnalyticsQueryKey({
        period: 'month',
        anchor: '2026-06-01',
        group_id: 3,
        teacher_id: 7,
        course_id: 12,
      }),
    ).toEqual([
      'admin',
      'attendance',
      {
        period: 'month',
        from: undefined,
        to: undefined,
        anchor: '2026-06-01',
        group_id: 3,
        teacher_id: 7,
        course_id: 12,
      },
    ]);
  });

  it('changes cache key when course scope changes', () => {
    const base = buildAttendanceAnalyticsQueryKey({ period: 'month' });
    const scoped = buildAttendanceAnalyticsQueryKey({ period: 'month', course_id: 5 });

    expect(base).not.toEqual(scoped);
  });
});

describe('admin/attendanceChartData', () => {
  it('maps series points with null rates out of chart data', () => {
    const result = mapAttendanceSeriesToChart([
      { key: '2026-06-01', label: '1 Jun', rate: 80, attended: 4, total: 5 },
      { key: '2026-06-02', label: '2 Jun', rate: null, attended: 0, total: 0 },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].rate).toBe(80);
  });
});

describe('admin/attendancePageLabels', () => {
  it('formats null attendance rate as dash', () => {
    expect(formatAttendanceRate(null)).toBe('—');
    expect(formatAttendanceRate(88)).toBe('88%');
  });
});

describe('admin/attendanceJournalsConfig', () => {
  const labels = {
    notFilled: 'Не заповнено',
    partial: 'Частково',
    filled: '{{filled}} / {{expected}}',
  };

  it('builds journal fill label with if-else branches', () => {
    expect(
      buildJournalFillLabel({ filled: 0, expected: 0, isComplete: false }, labels, (key) => key),
    ).toBe('Не заповнено');

    expect(
      buildJournalFillLabel({ filled: 2, expected: 2, isComplete: true }, labels, (key, opts) =>
        String(opts?.defaultValue ?? key),
      ),
    ).toBe('2 / 2');

    expect(
      buildJournalFillLabel({ filled: 1, expected: 3, isComplete: false }, labels, (key) => key),
    ).toBe('Частково (1/3)');
  });

  it('reads journal fill state from lesson meta', () => {
    const state = getJournalFillState({
      id: 1,
      attendance_journal: { filled: 2, expected: 5, is_complete: false },
    } as never);

    expect(state).toEqual({ filled: 2, expected: 5, isComplete: false });
  });
});

describe('admin/attendanceAlertsConfig', () => {
  it('counts alerts across sections', () => {
    expect(
      countAttendanceAlerts([
        {
          key: 'late_today',
          title: 'Late',
          items: [{ student_id: 1 } as never],
          formatItem: () => '',
        },
        { key: 'consecutive_absent', title: 'Absent', items: [], formatItem: () => '' },
      ]),
    ).toBe(1);
  });
});
