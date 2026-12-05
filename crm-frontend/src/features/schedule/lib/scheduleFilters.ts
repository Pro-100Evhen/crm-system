import type { TFunction } from 'i18next';
import {
  EMPTY_SCHEDULE_SEARCH,
  hasActiveScheduleSearch,
  type ScheduleLessonSearchFilters,
} from '@/utils/scheduleLessonFilters';

export function hasSchedulePrimaryFilters(
  groupFilter: number | '',
  teacherFilter: number | '',
): boolean {
  return groupFilter !== '' || teacherFilter !== '';
}

export function hasAnyScheduleFilters(
  groupFilter: number | '',
  teacherFilter: number | '',
  searchFilters: ScheduleLessonSearchFilters,
): boolean {
  return (
    hasSchedulePrimaryFilters(groupFilter, teacherFilter) || hasActiveScheduleSearch(searchFilters)
  );
}

export function createEmptyScheduleFiltersState() {
  return {
    groupFilter: '' as number | '',
    teacherFilter: '' as number | '',
    searchFilters: { ...EMPTY_SCHEDULE_SEARCH },
  };
}

export function formatScheduleLessonCountLabel(
  shownCount: number,
  loadedCount: number,
  t: TFunction,
): string {
  const base =
    shownCount === 1
      ? t('Schedule.filters.lessonCount_one', { count: shownCount })
      : t('Schedule.filters.lessonCount', { count: shownCount });

  if (shownCount === loadedCount) {
    return base;
  }

  return `${base}${t('Schedule.filters.loadedFrom', { total: loadedCount })}`;
}
