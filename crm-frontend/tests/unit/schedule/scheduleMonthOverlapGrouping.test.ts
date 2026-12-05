import { describe, expect, it } from 'vitest';

import { applyMonthViewOverlapGrouping } from '@/features/schedule/lib/scheduleMonthOverlapGrouping';
import type { ScheduleCalendarEvent } from '@/utils/scheduleCalendar';
import type { Lesson } from '@/types/schedule';

function makeEvent(
  id: number,
  start: string,
  overrides: Partial<Lesson> = {},
): ScheduleCalendarEvent {
  const startDate = new Date(start);
  const endDate = new Date(startDate.getTime() + 90 * 60 * 1000);

  return {
    id,
    title: `Lesson ${id}`,
    start: startDate,
    end: endDate,
    resource: {
      id,
      group_id: 1,
      course_id: 1,
      teacher_id: 1,
      start_time: start,
      end_time: endDate.toISOString(),
      cancelled: false,
      ...overrides,
    } as Lesson,
  };
}

describe('applyMonthViewOverlapGrouping', () => {
  it('keeps a single event per day unchanged', () => {
    const events = [makeEvent(1, '2026-03-02T12:00:00')];
    const result = applyMonthViewOverlapGrouping(events);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
    expect(result[0].overlapHidden).toBeUndefined();
  });

  it('groups multiple events on the same day into overlapHidden', () => {
    const events = [
      makeEvent(2, '2026-03-02T13:00:00'),
      makeEvent(1, '2026-03-02T12:00:00'),
      makeEvent(3, '2026-03-04T12:00:00'),
    ];

    const result = applyMonthViewOverlapGrouping(events);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe(1);
    expect(result[0].overlapHidden?.map((event) => event.id)).toEqual([2]);
    expect(result[1].id).toBe(3);
    expect(result[1].overlapHidden).toBeUndefined();
  });

  it('sorts output by start time across days', () => {
    const events = [
      makeEvent(3, '2026-03-04T12:00:00'),
      makeEvent(1, '2026-03-02T12:00:00'),
      makeEvent(2, '2026-03-02T13:00:00'),
    ];

    const result = applyMonthViewOverlapGrouping(events);

    expect(result.map((event) => event.id)).toEqual([1, 3]);
  });
});
