import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import { COURSE_COLOR_OPTIONS } from '@/features/admin/config/coursesPageConfig';
import i18n from '@/i18n';
import type { Lesson, LessonStatus } from '@/types/schedule';

export type LessonDisplayRole = 'admin' | 'teacher';

export function formatLessonClockRange(start: string, end: string, locale: Locale = uk): string {
  const s = parseISO(start);
  const e = parseISO(end);
  return `${format(s, 'HH:mm', { locale })} – ${format(e, 'HH:mm', { locale })}`;
}

export function formatLessonRange(start: string, end: string, locale: Locale = uk): string {
  const s = parseISO(start);
  const e = parseISO(end);
  return `${format(s, 'd MMM yyyy, HH:mm', { locale })} – ${format(e, 'HH:mm', { locale })}`;
}

export function lessonTitle(lesson: Lesson): string {
  const group = lesson.group?.name ?? i18n.t('common.groupNumber', { id: lesson.group_id });
  const course = lesson.course?.name ?? '';
  return course ? `${group} · ${course}` : group;
}

export function resolveLessonCourseColor(lesson: Lesson): string {
  if (lesson.course?.color) {
    return lesson.course.color;
  }

  const courseId = lesson.course?.id ?? lesson.course_id;
  const index = courseId % COURSE_COLOR_OPTIONS.length;

  return COURSE_COLOR_OPTIONS[index]?.value ?? '#3B82F6';
}

export const LESSON_STATUS_COLORS: Record<LessonStatus, string> = {
  scheduled: '#3b82f6',
  in_progress: '#eab308',
  completed: '#22c55e',
  cancelled: '#ef4444',
  closed: '#6b7280',
};

export function lessonTeacherName(lesson: Lesson): string {
  return lesson.teacher?.name ?? i18n.t('Schedule.status.byGroup');
}

export function lessonNumberLabel(lesson: Lesson): string | null {
  if (lesson.lesson_number == null || lesson.lesson_number < 1) {
    return null;
  }

  return String(lesson.lesson_number);
}

export function lessonNumberWithPrefix(lesson: Lesson): string | null {
  const number = lessonNumberLabel(lesson);
  return number ? i18n.t('common.lessonNumber', { number }) : null;
}

export function lessonCalendarShortTitle(lesson: Lesson): string {
  return lesson.group?.name ?? i18n.t('common.groupNumber', { id: lesson.group_id });
}

export function lessonCalendarTooltip(lesson: Lesson, now: Date = new Date()): string {
  const lines = [
    lessonNumberWithPrefix(lesson),
    lessonTitle(lesson),
    `${i18n.t('common.teacherPrefix')} ${lessonTeacherName(lesson)}`,
    lessonStatusLabel(lesson, 'admin', now),
  ].filter((line): line is string => Boolean(line));

  return lines.join('\n');
}

export function lessonCalendarTitle(lesson: Lesson, now: Date = new Date()): string {
  return `${lessonCalendarShortTitle(lesson)} · ${lessonStatusLabel(lesson, 'admin', now)}`;
}

function lessonStatusTranslationKey(status: LessonStatus): string {
  switch (status) {
    case 'in_progress':
      return 'Schedule.status.inProgress';
    case 'scheduled':
      return 'Schedule.status.scheduled';
    case 'completed':
      return 'Schedule.status.completed';
    case 'cancelled':
      return 'Schedule.status.cancelled';
    case 'closed':
      return 'Schedule.status.closed';
    default:
      return 'Schedule.status.scheduled';
  }
}

export type ScheduleLegendStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export function getScheduleLegendItems(): ReadonlyArray<{
  status: ScheduleLegendStatus;
  color: string;
  label: string;
}> {
  return [
    {
      status: 'scheduled',
      color: LESSON_STATUS_COLORS.scheduled,
      label: i18n.t('Schedule.status.scheduled'),
    },
    {
      status: 'in_progress',
      color: LESSON_STATUS_COLORS.in_progress,
      label: i18n.t('Schedule.status.inProgress'),
    },
    {
      status: 'completed',
      color: LESSON_STATUS_COLORS.completed,
      label: i18n.t('Schedule.status.completed'),
    },
    {
      status: 'cancelled',
      color: LESSON_STATUS_COLORS.cancelled,
      label: i18n.t('Schedule.status.cancelled'),
    },
  ];
}

export function isLessonCancelled(lesson: Pick<Lesson, 'status' | 'cancelled'>): boolean {
  return lesson.cancelled === true || lesson.status === 'cancelled';
}

export function computeLessonStatus(
  lesson: Pick<Lesson, 'start_time' | 'end_time' | 'status' | 'cancelled'>,
  now: Date = new Date(),
): LessonStatus {
  if (isLessonCancelled(lesson)) {
    return 'cancelled';
  }

  const start = parseISO(lesson.start_time);
  const end = parseISO(lesson.end_time);

  if (now < start) {
    return 'scheduled';
  }
  if (now < end) {
    return 'in_progress';
  }
  return 'completed';
}

export function getLessonNumberBadgeStyle(
  lesson: Pick<Lesson, 'start_time' | 'end_time' | 'status' | 'cancelled'>,
  now: Date = new Date(),
): { backgroundColor: string; color: string } {
  const statusKey = computeLessonStatus(lesson, now);
  const backgroundColor = LESSON_STATUS_COLORS[statusKey] ?? LESSON_STATUS_COLORS.scheduled;

  return {
    backgroundColor,
    color: '#ffffff',
  };
}

export function lessonStatusLabel(
  lesson: Pick<Lesson, 'start_time' | 'end_time' | 'status' | 'cancelled'>,
  role: LessonDisplayRole = 'admin',
  now: Date = new Date(),
): string {
  const effective = computeLessonStatus(lesson, now);

  if (effective === 'cancelled') {
    return role === 'teacher'
      ? i18n.t('Schedule.status.blocked')
      : i18n.t('Schedule.status.cancelled');
  }

  return i18n.t(lessonStatusTranslationKey(effective));
}

export function lessonStatusClasses(
  lesson: Pick<Lesson, 'start_time' | 'end_time' | 'status' | 'cancelled'>,
  now: Date = new Date(),
): string {
  const effective = computeLessonStatus(lesson, now);

  switch (effective) {
    case 'cancelled':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60';
    case 'in_progress':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60';
    case 'completed':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60';
    case 'scheduled':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[var(--color-surface-muted)] dark:text-[var(--color-text-secondary)] dark:border-[var(--color-border)]';
  }
}

function padDatetimePart(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDateToDatetimeLocal(date: Date): string {
  return `${date.getFullYear()}-${padDatetimePart(date.getMonth() + 1)}-${padDatetimePart(date.getDate())}T${padDatetimePart(date.getHours())}:${padDatetimePart(date.getMinutes())}`;
}

export function toDatetimeLocalValue(iso: string): string {
  return formatDateToDatetimeLocal(parseISO(iso));
}

export function fromDatetimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}
