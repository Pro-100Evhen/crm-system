import {
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import type { View } from 'react-big-calendar';
import type { Lesson } from '@/types/schedule';
import { computeLessonStatus, resolveLessonCourseColor } from './scheduleDisplay';

export interface ScheduleCalendarEvent {
  id: number;
  title: string;
  start: Date;
  end: Date;
  resource: Lesson;
  overlapHidden?: ScheduleCalendarEvent[];
}

export function calendarVisibleRange(view: View, anchor: Date): { from: string; to: string } {
  if (view === 'month') {
    const from = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
    const to = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (view === 'week') {
    const from = startOfWeek(anchor, { weekStartsOn: 1 });
    const to = endOfWeek(anchor, { weekStartsOn: 1 });
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (view === 'agenda') {
    const from = new Date(anchor);
    from.setHours(0, 0, 0, 0);
    const to = new Date(anchor);
    to.setHours(23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  const from = new Date(anchor);
  from.setHours(0, 0, 0, 0);
  const to = new Date(anchor);
  to.setHours(23, 59, 59, 999);
  return { from: from.toISOString(), to: to.toISOString() };
}

export interface WeekPickerOption {
  value: string;
  label: string;
}

export function formatWeekRangeLabel(weekStart: Date, weekEnd: Date, locale: Locale = uk): string {
  if (isSameMonth(weekStart, weekEnd)) {
    return `${format(weekStart, 'd', { locale })}–${format(weekEnd, 'd MMMM yyyy', { locale })}`;
  }

  return `${format(weekStart, 'd MMM', { locale })} – ${format(weekEnd, 'd MMM yyyy', { locale })}`;
}

export function buildWeekOptionsForMonth(
  monthAnchor: Date,
  locale: Locale = uk,
): WeekPickerOption[] {
  const monthStart = startOfMonth(monthAnchor);
  const monthEnd = endOfMonth(monthAnchor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });

  const options: WeekPickerOption[] = [];
  const seen = new Set<string>();

  let cursor = gridStart;
  while (cursor <= addWeeks(monthEnd, 1)) {
    const weekStart = cursor;
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

    if (weekEnd >= monthStart && weekStart <= monthEnd) {
      const value = format(weekStart, 'yyyy-MM-dd');
      if (!seen.has(value)) {
        seen.add(value);
        options.push({
          value,
          label: formatWeekRangeLabel(weekStart, weekEnd, locale),
        });
      }
    }

    cursor = addWeeks(cursor, 1);
    if (options.length >= 6) {
      break;
    }
  }

  return options;
}

export function buildWeekPickerOptions(anchor: Date, locale: Locale = uk): WeekPickerOption[] {
  const options = buildWeekOptionsForMonth(anchor, locale);
  const currentStart = startOfWeek(anchor, { weekStartsOn: 1 });
  const currentKey = format(currentStart, 'yyyy-MM-dd');

  if (!options.some((o) => o.value === currentKey)) {
    const weekEnd = endOfWeek(currentStart, { weekStartsOn: 1 });
    options.push({
      value: currentKey,
      label: formatWeekRangeLabel(currentStart, weekEnd, locale),
    });
    options.sort((a, b) => a.value.localeCompare(b.value));
  }

  return options;
}

export function getLessonCalendarChipStyle(lesson: Lesson): {
  backgroundColor: string;
  borderColor: string;
  opacity: number;
} {
  const statusKey = computeLessonStatus(lesson);
  const color = resolveLessonCourseColor(lesson);

  return {
    backgroundColor: color,
    borderColor: color,
    opacity: statusKey === 'cancelled' ? 0.65 : 1,
  };
}

export function lessonCalendarEventStyle(): {
  style: {
    backgroundColor: string;
    borderColor: string;
    opacity?: number;
  };
  className?: string;
} {
  return {
    style: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
    className: 'lesson-calendar-event-wrap',
  };
}
