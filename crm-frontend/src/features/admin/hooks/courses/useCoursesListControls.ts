import { useCallback, useMemo, useState } from 'react';

import { filterBySearchQuery } from '@/features/admin/lib/adminSearch';
import {
  filterCoursesByStatus,
  hasCoursesListFilters,
  sortCourses,
} from '@/features/admin/lib/coursesList';
import type { AdminCourse, CoursesSort, CoursesStatusFilter } from '@/types/courses';

export function useCoursesListControls(courses: AdminCourse[]) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [statusFilter, setStatusFilterState] = useState<CoursesStatusFilter>('all');
  const [sort, setSortState] = useState<CoursesSort>('nameAsc');

  const filteredCourses = useMemo(() => {
    const bySearch = filterBySearchQuery(courses, searchQuery, (course) =>
      [course.name, course.code ?? ''].join(' '),
    );

    const byStatus = filterCoursesByStatus(bySearch, statusFilter);

    return sortCourses(byStatus, sort);
  }, [courses, searchQuery, statusFilter, sort]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
  }, []);

  const setStatusFilter = useCallback((value: CoursesStatusFilter) => {
    setStatusFilterState(value);
  }, []);

  const setSort = useCallback((value: CoursesSort) => {
    setSortState(value);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchQueryState('');
    setStatusFilterState('all');
    setSortState('nameAsc');
  }, []);

  const hasActiveFilters = hasCoursesListFilters({
    searchQuery,
    statusFilter,
  });

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sort,
    setSort,
    filteredCourses,
    hasActiveFilters,
    clearFilters,
  };
}
