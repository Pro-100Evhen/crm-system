import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { CoursesFiltersProps } from '@/features/admin/components/courses/CoursesFilters';
import { useCoursesListControls } from '@/features/admin/hooks/courses/useCoursesListControls';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { useAdminArchivedGroupCourses } from '@/hooks/queries/useAdminArchivedGroupCourses';
import { useAdminCourses } from '@/hooks/queries/useAdminCourses';
import { useAdminCoursesStatistics } from '@/hooks/queries/useAdminCoursesStatistics';
import { EMPTY_COURSES_STATS } from '@/types/courses';

export function useCoursesPage() {
  const queryClient = useQueryClient();

  const { data: courses = [], isLoading, isFetching } = useAdminCourses();
  const { data: archivedGroupCourses = [] } = useAdminArchivedGroupCourses(!isLoading);
  const { data: stats = EMPTY_COURSES_STATS } = useAdminCoursesStatistics(!isLoading);

  const list = useCoursesListControls(courses);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);

  const toggleCourse = useCallback((courseId: number) => {
    setExpandedCourseId((current) => (current === courseId ? null : courseId));
  }, []);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.courses() });
    void queryClient.invalidateQueries({ queryKey: adminKeys.archivedGroupCourses() });
    void queryClient.invalidateQueries({ queryKey: adminKeys.coursesStatistics() });
  }, [queryClient]);

  const openArchiveModal = useCallback(() => setArchiveModalOpen(true), []);
  const closeArchiveModal = useCallback(() => setArchiveModalOpen(false), []);

  const filtersProps: CoursesFiltersProps = useMemo(
    () => ({
      statusFilter: list.statusFilter,
      onStatusFilterChange: list.setStatusFilter,
      sort: list.sort,
      onSortChange: list.setSort,
      resultCount: list.filteredCourses.length,
      totalCount: courses.length,
      hasActiveFilters: list.hasActiveFilters,
      onClearFilters: list.clearFilters,
    }),
    [courses.length, list],
  );

  return {
    searchQuery: list.searchQuery,
    setSearchQuery: list.setSearchQuery,
    refresh,
    isLoading,
    isFetching,
    courses,
    filteredCourses: list.filteredCourses,
    expandedCourseId,
    toggleCourse,
    stats,
    filtersProps,
    archivedGroupCoursesCount: archivedGroupCourses.length,
    archiveModalOpen,
    openArchiveModal,
    closeArchiveModal,
  };
}
