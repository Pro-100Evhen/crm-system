import { describe, expect, it } from 'vitest';
import {
  buildBulkLessonSlots,
  detectTeacherScheduleConflict,
  findTeacherLessonConflict,
  intervalsOverlap,
  resolveEffectiveTeacherId,
} from '@/utils/scheduleValidation';
import type { Lesson, ScheduleGroupRef } from '@/types/schedule';

describe('schedule/scheduleValidation', () => {
  it('intervalsOverlap detects overlapping ranges', () => {
    const aStart = new Date('2026-06-10T10:00:00');
    const aEnd = new Date('2026-06-10T11:00:00');
    const bStart = new Date('2026-06-10T10:30:00');
    const bEnd = new Date('2026-06-10T11:30:00');
    expect(intervalsOverlap(aStart, aEnd, bStart, bEnd)).toBe(true);
  });

  it('intervalsOverlap returns false for adjacent non-overlapping ranges', () => {
    const aStart = new Date('2026-06-10T10:00:00');
    const aEnd = new Date('2026-06-10T11:00:00');
    const bStart = new Date('2026-06-10T11:00:00');
    const bEnd = new Date('2026-06-10T12:00:00');
    expect(intervalsOverlap(aStart, aEnd, bStart, bEnd)).toBe(false);
  });

  it('resolveEffectiveTeacherId falls back to group teacher', () => {
    const groups: ScheduleGroupRef[] = [{ id: 5, name: 'G', teacher_id: 99 }];
    expect(resolveEffectiveTeacherId(null, 5, groups)).toBe(99);
    expect(resolveEffectiveTeacherId(7, 5, groups)).toBe(7);
  });

  it('findTeacherLessonConflict ignores cancelled lessons', () => {
    const lessons: Lesson[] = [
      {
        id: 2,
        group_id: 1,
        course_id: 1,
        teacher_id: 5,
        start_time: '2026-06-10T10:00:00.000Z',
        end_time: '2026-06-10T11:00:00.000Z',
        status: 'cancelled',
        cancelled: true,
      },
    ];
    const conflict = findTeacherLessonConflict(
      5,
      new Date('2026-06-10T10:00:00.000Z'),
      new Date('2026-06-10T11:00:00.000Z'),
      lessons,
    );
    expect(conflict).toBeUndefined();
  });

  it('buildBulkLessonSlots creates weekly slots', () => {
    const slots = buildBulkLessonSlots(
      '2026-06-10T10:00:00.000Z',
      '2026-06-10T11:00:00.000Z',
      'weekly',
      2,
    );
    expect(slots).toHaveLength(2);
    expect(slots[1].start.getTime() - slots[0].start.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('detectTeacherScheduleConflict returns message when teacher busy', () => {
    const groups: ScheduleGroupRef[] = [{ id: 1, name: 'G', teacher_id: 5 }];
    const lessons: Lesson[] = [
      {
        id: 99,
        group_id: 2,
        course_id: 1,
        teacher_id: 5,
        start_time: '2026-06-10T10:00:00.000Z',
        end_time: '2026-06-10T11:00:00.000Z',
        status: 'scheduled',
        cancelled: false,
      },
    ];

    const message = detectTeacherScheduleConflict({
      teacherId: 5,
      groupId: 1,
      groups,
      startTimeLocal: '2026-06-10T12:00',
      endTimeLocal: '2026-06-10T10:30',
      lessons,
      repeating: false,
    });

    // Note: local datetime parsing — use same window as existing lesson in UTC
    const msg2 = detectTeacherScheduleConflict({
      teacherId: 5,
      groupId: 1,
      groups,
      startTimeLocal: toLocalInput('2026-06-10T10:00:00.000Z'),
      endTimeLocal: toLocalInput('2026-06-10T11:00:00.000Z'),
      lessons,
      repeating: false,
    });
    expect(msg2).toBe('У викладача вже є заняття в цей час');
    expect(message).toBeNull();
  });
});

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
