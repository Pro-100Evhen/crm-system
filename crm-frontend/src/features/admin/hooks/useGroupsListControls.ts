import { useCallback, useEffect, useMemo, useState } from 'react';

import { filterBySearchQuery } from '@/features/admin/lib/adminSearch';
import {
  buildTeacherFilterOptions,
  filterGroupsByStatus,
  filterGroupsByTeacher,
  hasGroupsListFilters,
  paginateGroups,
  sortGroups,
} from '@/features/admin/lib/groupsList';
import type {
  AdminGroup,
  GroupsSort,
  GroupsStatusFilter,
  GroupsTeacherFilter,
} from '@/types/admin';

export function useGroupsListControls(groups: AdminGroup[]) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [statusFilter, setStatusFilterState] = useState<GroupsStatusFilter>('all');
  const [teacherFilter, setTeacherFilterState] = useState<GroupsTeacherFilter>('all');
  const [sort, setSortState] = useState<GroupsSort>('nameAsc');
  const [page, setPage] = useState(1);

  const teacherOptions = useMemo(() => buildTeacherFilterOptions(groups), [groups]);

  const filteredGroups = useMemo(() => {
    const bySearch = filterBySearchQuery(groups, searchQuery, (group) =>
      [group.name, group.teacher?.name ?? ''].join(' '),
    );

    const byStatus = filterGroupsByStatus(bySearch, statusFilter);
    const byTeacher = filterGroupsByTeacher(byStatus, teacherFilter);

    return sortGroups(byTeacher, sort);
  }, [groups, searchQuery, statusFilter, teacherFilter, sort]);

  const { items: paginatedGroups, pagination } = useMemo(
    () => paginateGroups(filteredGroups, page),
    [filteredGroups, page],
  );

  useEffect(() => {
    setPage((current) => Math.min(current, pagination.lastPage));
  }, [pagination.lastPage]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value: GroupsStatusFilter) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const setTeacherFilter = useCallback((value: GroupsTeacherFilter) => {
    setTeacherFilterState(value);
    setPage(1);
  }, []);

  const setSort = useCallback((value: GroupsSort) => {
    setSortState(value);
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchQueryState('');
    setStatusFilterState('all');
    setTeacherFilterState('all');
    setSortState('nameAsc');
    setPage(1);
  }, []);

  const hasActiveFilters = hasGroupsListFilters({
    searchQuery,
    statusFilter,
    teacherFilter,
  });

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    teacherFilter,
    setTeacherFilter,
    sort,
    setSort,
    page,
    setPage,
    teacherOptions,
    filteredGroups,
    paginatedGroups,
    pagination,
    hasActiveFilters,
    clearFilters,
  };
}
