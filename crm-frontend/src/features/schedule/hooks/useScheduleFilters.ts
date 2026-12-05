import { useMemo, useState } from 'react';
import {
  EMPTY_SCHEDULE_SEARCH,
  hasActiveScheduleSearch,
  type ScheduleLessonSearchFilters,
} from '@/utils/scheduleLessonFilters';
import {
  hasAnyScheduleFilters,
  hasSchedulePrimaryFilters,
} from '@/features/schedule/lib/scheduleFilters';
import { resolveEntityName } from '@/features/schedule/lib/scheduleSelectOptions';
import type { IdNameEntity } from '@/features/schedule/lib/scheduleSelectOptions';

export function useScheduleFilters(teachers: IdNameEntity[]) {
  const [groupFilter, setGroupFilter] = useState<number | ''>('');
  const [teacherFilter, setTeacherFilter] = useState<number | ''>('');
  const [searchFilters, setSearchFilters] =
    useState<ScheduleLessonSearchFilters>(EMPTY_SCHEDULE_SEARCH);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const hasAdvancedSearch = hasActiveScheduleSearch(searchFilters);
  const hasPrimaryFilters = hasSchedulePrimaryFilters(groupFilter, teacherFilter);
  const hasAnyFilter = hasAnyScheduleFilters(groupFilter, teacherFilter, searchFilters);

  const selectedTeacherName = useMemo(
    () => resolveEntityName(teachers, teacherFilter),
    [teacherFilter, teachers],
  );

  const clearAllFilters = () => {
    setGroupFilter('');
    setTeacherFilter('');
    setSearchFilters(EMPTY_SCHEDULE_SEARCH);
    setAdvancedOpen(false);
  };

  return {
    groupFilter,
    setGroupFilter,
    teacherFilter,
    setTeacherFilter,
    searchFilters,
    setSearchFilters,
    advancedOpen,
    setAdvancedOpen,
    hasAdvancedSearch,
    hasPrimaryFilters,
    hasAnyFilter,
    selectedTeacherName,
    clearAllFilters,
  };
}
