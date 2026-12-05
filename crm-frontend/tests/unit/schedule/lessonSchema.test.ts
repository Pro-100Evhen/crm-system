import { describe, expect, it } from 'vitest';
import {
  attendanceJournalSchema,
  lessonFormSchema,
  parseAttendanceGrade,
  parseLessonTeacherId,
  selectedWeekdaysFromForm,
} from '@/features/schedule/schemas/lessonSchema';

describe('schedule/lessonSchema', () => {
  const validBase = {
    group_id: 1,
    course_id: 2,
    start_time: '2026-06-10T10:00',
    end_time: '2026-06-10T11:00',
    cancelled: false,
    repeating: false,
    repeat_mode: 'weekdays' as const,
    period_type: 'month' as const,
    weekday_1: false,
    weekday_2: false,
    weekday_3: false,
    weekday_4: false,
    weekday_5: false,
    weekday_6: false,
    weekday_7: false,
  };

  it('accepts valid single lesson form', () => {
    const result = lessonFormSchema.safeParse(validBase);
    expect(result.success).toBe(true);
  });

  it('rejects end_time before start_time', () => {
    const result = lessonFormSchema.safeParse({
      ...validBase,
      start_time: '2026-06-10T12:00',
      end_time: '2026-06-10T11:00',
    });
    expect(result.success).toBe(false);
  });

  it('requires weekdays when repeating in weekdays mode', () => {
    const result = lessonFormSchema.safeParse({
      ...validBase,
      repeating: true,
      repeat_mode: 'weekdays',
    });
    expect(result.success).toBe(false);
  });

  it('selectedWeekdaysFromForm collects checked days', () => {
    const values = lessonFormSchema.parse({
      ...validBase,
      weekday_1: true,
      weekday_3: true,
    });
    expect(selectedWeekdaysFromForm(values)).toEqual([1, 3]);
  });

  it('parseLessonTeacherId handles empty teacher', () => {
    expect(parseLessonTeacherId('')).toBeNull();
    expect(parseLessonTeacherId(5)).toBe(5);
  });

  it('attendanceJournalSchema validates grade range', () => {
    const ok = attendanceJournalSchema.safeParse({
      records: [{ student_id: 1, status: 'present', grade: 10 }],
    });
    const bad = attendanceJournalSchema.safeParse({
      records: [{ student_id: 1, status: 'present', grade: 15 }],
    });
    expect(ok.success).toBe(true);
    expect(bad.success).toBe(false);
  });

  it('parseAttendanceGrade rounds valid grades', () => {
    expect(parseAttendanceGrade('8')).toBe(8);
    expect(parseAttendanceGrade('')).toBeNull();
    expect(parseAttendanceGrade(12.4)).toBe(12);
  });
});
