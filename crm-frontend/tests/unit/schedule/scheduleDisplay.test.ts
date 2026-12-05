import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  computeLessonStatus,
  isLessonCancelled,
  lessonNumberWithPrefix,
  lessonStatusLabel,
  lessonTitle,
  toDatetimeLocalValue,
  fromDatetimeLocalValue,
} from '@/utils/scheduleDisplay';
import type { Lesson } from '@/types/schedule';

function lesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 1,
    group_id: 5,
    course_id: 2,
    lesson_number: null,
    teacher_id: 3,
    start_time: '2026-06-10T10:00:00.000Z',
    end_time: '2026-06-10T11:00:00.000Z',
    status: 'scheduled',
    cancelled: false,
    group: { id: 5, name: 'Group A', teacher_id: 3 },
    course: { id: 2, name: 'Math' },
    ...overrides,
  };
}

describe('schedule/scheduleDisplay', () => {
  it('isLessonCancelled detects cancelled flag and status', () => {
    expect(isLessonCancelled({ status: 'scheduled', cancelled: true })).toBe(true);
    expect(isLessonCancelled({ status: 'cancelled', cancelled: false })).toBe(true);
    expect(isLessonCancelled({ status: 'scheduled', cancelled: false })).toBe(false);
  });

  it('computeLessonStatus returns scheduled before start', () => {
    const now = new Date('2026-06-10T09:00:00.000Z');
    expect(computeLessonStatus(lesson(), now)).toBe('scheduled');
  });

  it('computeLessonStatus returns in_progress during lesson', () => {
    const now = new Date('2026-06-10T10:30:00.000Z');
    expect(computeLessonStatus(lesson(), now)).toBe('in_progress');
  });

  it('computeLessonStatus returns completed after end', () => {
    const now = new Date('2026-06-10T12:00:00.000Z');
    expect(computeLessonStatus(lesson(), now)).toBe('completed');
  });

  it('computeLessonStatus returns cancelled when flagged', () => {
    const now = new Date('2026-06-10T10:30:00.000Z');
    expect(computeLessonStatus(lesson({ cancelled: true }), now)).toBe('cancelled');
  });

  it('lessonStatusLabel uses teacher wording for cancelled', () => {
    expect(lessonStatusLabel(lesson({ cancelled: true }), 'teacher')).toBe(
      i18n.t('Schedule.status.blocked'),
    );
    expect(lessonStatusLabel(lesson({ cancelled: true }), 'admin')).toBe(
      i18n.t('Schedule.status.cancelled'),
    );
  });

  it('lessonTitle combines group and course', () => {
    expect(lessonTitle(lesson())).toBe('Group A · Math');
    expect(lessonTitle(lesson({ course: undefined }))).toBe('Group A');
  });

  it('lessonNumberWithPrefix formats lesson number', () => {
    expect(lessonNumberWithPrefix(lesson({ lesson_number: 4 }))).toBe(
      i18n.t('common.lessonNumber', { number: 4 }),
    );
    expect(lessonNumberWithPrefix(lesson({ lesson_number: null }))).toBeNull();
  });

  it('datetime-local roundtrip preserves local wall time fields', () => {
    const local = '2026-06-10T14:30';
    const iso = fromDatetimeLocalValue(local);
    expect(toDatetimeLocalValue(iso)).toBe(local);
  });
});
