import { describe, expect, it } from 'vitest';
import {
  buildWeekPickerOptions,
  calendarVisibleRange,
  getLessonCalendarChipStyle,
  lessonCalendarEventStyle,
} from '@/utils/scheduleCalendar';
import type { Lesson } from '@/types/schedule';

describe('schedule/scheduleCalendar', () => {
  const anchor = new Date('2026-06-15T12:00:00.000Z');

  it('calendarVisibleRange returns week bounds for week view', () => {
    const range = calendarVisibleRange('week', anchor);
    expect(new Date(range.from).getTime()).toBeLessThan(new Date(range.to).getTime());
  });

  it('calendarVisibleRange returns month grid bounds for month view', () => {
    const range = calendarVisibleRange('month', anchor);
    const from = new Date(range.from);
    const to = new Date(range.to);
    expect(to.getTime() - from.getTime()).toBeGreaterThan(7 * 24 * 60 * 60 * 1000);
  });

  it('buildWeekPickerOptions includes current week', () => {
    const options = buildWeekPickerOptions(anchor);
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((o) => o.value && o.label)).toBe(true);
  });

  it('getLessonCalendarChipStyle uses course color and lowers opacity for cancelled lessons', () => {
    const lesson: Lesson = {
      id: 1,
      group_id: 1,
      course_id: 1,
      teacher_id: 1,
      start_time: '2020-01-01T10:00:00.000Z',
      end_time: '2020-01-01T11:00:00.000Z',
      status: 'cancelled',
      cancelled: true,
      course: { id: 1, name: 'Spanish', color: '#A855F7' },
    };
    const style = getLessonCalendarChipStyle(lesson);
    expect(style.backgroundColor).toBe('#A855F7');
    expect(style.opacity).toBe(0.65);
  });

  it('lessonCalendarEventStyle uses transparent wrapper for unified chip layout', () => {
    const style = lessonCalendarEventStyle();
    expect(style.style.backgroundColor).toBe('transparent');
  });
});
