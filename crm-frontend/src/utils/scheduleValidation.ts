import type { Lesson, ScheduleGroupRef } from '@/types/schedule';
import { fromDatetimeLocalValue, isLessonCancelled } from './scheduleDisplay';

export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

export function resolveEffectiveTeacherId(
  teacherId: number | null | undefined,
  groupId: number,
  groups: ScheduleGroupRef[],
): number | null {
  if (teacherId != null && teacherId > 0) {
    return teacherId;
  }
  const group = groups.find((g) => g.id === groupId);
  return group?.teacher_id ?? null;
}

export function findTeacherLessonConflict(
  teacherId: number,
  start: Date,
  end: Date,
  lessons: Lesson[],
  exceptLessonId?: number,
): Lesson | undefined {
  return lessons.find((lesson) => {
    if (exceptLessonId != null && lesson.id === exceptLessonId) {
      return false;
    }
    if (lesson.teacher_id !== teacherId) {
      return false;
    }
    if (isLessonCancelled(lesson)) {
      return false;
    }
    return intervalsOverlap(start, end, new Date(lesson.start_time), new Date(lesson.end_time));
  });
}

export function buildBulkLessonSlots(
  startIso: string,
  endIso: string,
  frequency: 'daily' | 'weekly',
  count: number,
): { start: Date; end: Date }[] {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const durationMs = end.getTime() - start.getTime();
  const slots: { start: Date; end: Date }[] = [];

  for (let i = 0; i < count; i++) {
    const slotStart = new Date(start);
    if (frequency === 'daily') {
      slotStart.setDate(slotStart.getDate() + i);
    } else {
      slotStart.setDate(slotStart.getDate() + i * 7);
    }
    slots.push({
      start: slotStart,
      end: new Date(slotStart.getTime() + durationMs),
    });
  }

  return slots;
}

export function resolveMonthEndDate(startIso: string): string {
  const start = new Date(startIso);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);
  end.setDate(end.getDate() - 1);
  return end.toISOString().slice(0, 10);
}

export function buildWeekdayBulkSlots(params: {
  startIso: string;
  endIso: string;
  weekdays: number[];
  periodType: 'month' | 'end_date';
  endDate?: string;
  maxCount?: number;
}): { start: Date; end: Date }[] {
  const start = new Date(params.startIso);
  const templateEnd = new Date(params.endIso);
  const durationMs = templateEnd.getTime() - start.getTime();

  const periodEnd = new Date(
    params.periodType === 'month'
      ? `${resolveMonthEndDate(params.startIso)}T23:59:59`
      : `${params.endDate}T23:59:59`,
  );

  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const slots: { start: Date; end: Date }[] = [];

  while (cursor <= periodEnd) {
    const isoDay = cursor.getDay() === 0 ? 7 : cursor.getDay();
    if (params.weekdays.includes(isoDay)) {
      const slotStart = new Date(cursor);
      slotStart.setHours(start.getHours(), start.getMinutes(), start.getSeconds(), 0);
      slots.push({
        start: slotStart,
        end: new Date(slotStart.getTime() + durationMs),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
    if (params.maxCount != null && slots.length >= params.maxCount) {
      break;
    }
  }

  return slots.slice(0, 52);
}

export function detectTeacherScheduleConflict(params: {
  teacherId: number | null;
  groupId: number;
  groups: ScheduleGroupRef[];
  startTimeLocal: string;
  endTimeLocal: string;
  lessons: Lesson[];
  exceptLessonId?: number;
  repeating?: boolean;
  repeatMode?: 'interval' | 'weekdays';
  frequency?: 'daily' | 'weekly';
  repeatCount?: number;
  weekdays?: number[];
  periodType?: 'month' | 'end_date';
  endDate?: string;
}): string | null {
  const effectiveTeacherId = resolveEffectiveTeacherId(
    params.teacherId,
    params.groupId,
    params.groups,
  );

  if (effectiveTeacherId == null) {
    return null;
  }

  const startIso = fromDatetimeLocalValue(params.startTimeLocal);
  const endIso = fromDatetimeLocalValue(params.endTimeLocal);

  let slots: { start: Date; end: Date }[];

  if (!params.repeating) {
    slots = [{ start: new Date(startIso), end: new Date(endIso) }];
  } else if (params.repeatMode === 'weekdays' && params.weekdays && params.weekdays.length > 0) {
    slots = buildWeekdayBulkSlots({
      startIso,
      endIso,
      weekdays: params.weekdays,
      periodType: params.periodType ?? 'month',
      endDate: params.endDate,
      maxCount: params.repeatCount,
    });
  } else {
    slots = buildBulkLessonSlots(
      startIso,
      endIso,
      params.frequency ?? 'weekly',
      params.repeatCount ?? 1,
    );
  }

  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (intervalsOverlap(slots[i].start, slots[i].end, slots[j].start, slots[j].end)) {
        return 'У викладача вже є заняття в цей час';
      }
    }

    const conflict = findTeacherLessonConflict(
      effectiveTeacherId,
      slots[i].start,
      slots[i].end,
      params.lessons,
      params.exceptLessonId,
    );

    if (conflict) {
      return 'У викладача вже є заняття в цей час';
    }
  }

  return null;
}
