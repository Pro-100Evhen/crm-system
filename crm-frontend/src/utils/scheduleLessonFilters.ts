import { format, getISODay, parseISO, addDays } from 'date-fns';
import type { Lesson } from '@/types/schedule';
import { scheduleCalendarLocale } from '@/features/schedule/lib/scheduleCalendarCulture';

export interface ScheduleLessonSearchFilters {
  month: string;
  dayOfMonth: number | '';
  weekday: number | '';
  hour: number | '';
}

export const EMPTY_SCHEDULE_SEARCH: ScheduleLessonSearchFilters = {
  month: '',
  dayOfMonth: '',
  weekday: '',
  hour: '',
};

export function hasActiveScheduleSearch(filters: ScheduleLessonSearchFilters): boolean {
  return (
    filters.month !== '' ||
    filters.dayOfMonth !== '' ||
    filters.weekday !== '' ||
    filters.hour !== ''
  );
}

export function lessonMatchesSearchFilters(
  lesson: Lesson,
  filters: ScheduleLessonSearchFilters,
): boolean {
  const start = parseISO(lesson.start_time);

  if (filters.month !== '' && format(start, 'yyyy-MM') !== filters.month) {
    return false;
  }

  if (filters.dayOfMonth !== '' && start.getDate() !== filters.dayOfMonth) {
    return false;
  }

  if (filters.weekday !== '' && getISODay(start) !== filters.weekday) {
    return false;
  }

  if (filters.hour !== '' && start.getHours() !== filters.hour) {
    return false;
  }

  return true;
}

export function buildDayOfMonthOptions(): { value: number; label: string }[] {
  return Array.from({ length: 31 }, (_, i) => {
    const day = i + 1;
    return { value: day, label: String(day) };
  });
}

export function buildWeekdayOptions(culture?: string): { value: number; label: string }[] {
  const locale = scheduleCalendarLocale(culture);
  const monday = new Date(2024, 0, 1);

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    return {
      value: index + 1,
      label: format(date, 'EEEE', { locale }),
    };
  });
}

export function buildHourOptions(): { value: number; label: string }[] {
  return Array.from({ length: 24 }, (_, hour) => ({
    value: hour,
    label: `${String(hour).padStart(2, '0')}:00`,
  }));
}
