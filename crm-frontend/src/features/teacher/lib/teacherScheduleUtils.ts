import { format, isToday, parseISO, type Locale } from 'date-fns';
import type { TFunction } from 'i18next';

import type { Lesson } from '@/types/schedule';

export function dayGroupLabel(iso: string, t: TFunction, locale: Locale): string {
  const date = parseISO(iso);
  if (isToday(date)) {
    return t('Schedule.calendar.today');
  }
  return format(date, 'd MMMM yyyy', { locale });
}

export function sortLessonsByStartTime(lessons: Lesson[]): Lesson[] {
  return [...lessons].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime(),
  );
}

export function groupLessonsByDay(
  lessons: Lesson[],
  t: TFunction,
  locale: Locale,
): [string, Lesson[]][] {
  const map = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const key = dayGroupLabel(lesson.start_time, t, locale);
    const dayLessons = map.get(key) ?? [];
    dayLessons.push(lesson);
    map.set(key, dayLessons);
  }
  return [...map.entries()];
}

export function isLessonToday(lesson: Lesson): boolean {
  return isToday(parseISO(lesson.start_time));
}

export function dayHasTodayLesson(dayLessons: Lesson[]): boolean {
  return dayLessons.some(isLessonToday);
}
