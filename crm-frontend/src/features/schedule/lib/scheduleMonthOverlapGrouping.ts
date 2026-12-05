import { format } from 'date-fns';

import type { ScheduleCalendarEvent } from '@/utils/scheduleCalendar';

function dayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

function withoutOverlapHidden(event: ScheduleCalendarEvent): ScheduleCalendarEvent {
  const next = { ...event };
  delete next.overlapHidden;
  return next;
}

/**
 * Month view shows one lesson chip per day; additional lessons on the same day
 * are attached to `overlapHidden` so LessonCalendarEvent can render "+n ще".
 */
export function applyMonthViewOverlapGrouping(
  events: ScheduleCalendarEvent[],
): ScheduleCalendarEvent[] {
  const byDay = new Map<string, ScheduleCalendarEvent[]>();

  for (const event of events) {
    const key = dayKey(event.start);
    const bucket = byDay.get(key) ?? [];
    bucket.push(event);
    byDay.set(key, bucket);
  }

  const result: ScheduleCalendarEvent[] = [];

  for (const dayEvents of byDay.values()) {
    if (dayEvents.length === 1) {
      result.push(withoutOverlapHidden(dayEvents[0]));
      continue;
    }

    const sorted = [...dayEvents].sort((a, b) => a.start.getTime() - b.start.getTime());
    const [primary, ...hidden] = sorted;

    result.push({
      ...withoutOverlapHidden(primary),
      overlapHidden: hidden.map(withoutOverlapHidden),
    });
  }

  return result.sort((a, b) => a.start.getTime() - b.start.getTime());
}
