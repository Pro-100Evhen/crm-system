import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import type { GroupsFiltersBarProps } from '@/features/admin/components/groups/GroupsFiltersBar';
import type { GroupsListSectionProps } from '@/features/admin/components/groups/GroupsListSection';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import { computeGroupsPageStats } from '@/features/admin/lib/groupsList';
import { formatAdminQueryError } from '@/features/admin/lib/adminQueryError';
import { useGroupsListControls } from '@/features/admin/hooks/useGroupsListControls';
import { useAdminActiveGroups } from '@/hooks/queries/useAdminActiveGroups';
import { useAdminArchivedGroups } from '@/hooks/queries/useAdminArchivedGroups';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useGroupsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: groups = [], isLoading, isFetching, isError, error } = useAdminActiveGroups();

  const { data: archivedGroups = [] } = useAdminArchivedGroups(!isLoading);

  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);

  const list = useGroupsListControls(groups);

  const stats = useMemo(() => computeGroupsPageStats(groups), [groups]);

  const errorMessage = isError ? formatAdminQueryError(error, t('GroupsTab.loadError')) : null;

  const isEmptyDatabase = !isLoading && groups.length === 0;
  const isEmptyFiltered = !isLoading && groups.length > 0 && list.filteredGroups.length === 0;

  const toggleGroup = useCallback((groupId: number) => {
    setExpandedGroupId((current) => (current === groupId ? null : groupId));
  }, []);

  const openArchiveModal = useCallback(() => setArchiveModalOpen(true), []);
  const closeArchiveModal = useCallback(() => setArchiveModalOpen(false), []);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.activeGroups() });
    void queryClient.invalidateQueries({ queryKey: adminKeys.archivedGroups() });
  }, [queryClient]);

  const filtersBarProps: GroupsFiltersBarProps = {
    statusFilter: list.statusFilter,
    onStatusFilterChange: list.setStatusFilter,
    teacherFilter: list.teacherFilter,
    onTeacherFilterChange: list.setTeacherFilter,
    teacherOptions: list.teacherOptions,
    sort: list.sort,
    onSortChange: list.setSort,
    resultCount: list.filteredGroups.length,
    totalCount: groups.length,
    hasActiveFilters: list.hasActiveFilters,
    onClearFilters: list.clearFilters,
  };

  const buildListSectionProps = (
    rowActions: GroupRowActions,
    showGroupActions = true,
  ): GroupsListSectionProps => ({
    groups: list.paginatedGroups,
    pagination: list.pagination,
    isLoading,
    isEmptyFiltered,
    expandedGroupId,
    onToggleExpand: toggleGroup,
    onPageChange: list.setPage,
    onClearFilters: list.clearFilters,
    rowActions,
    showGroupActions,
  });

  return {
    searchQuery: list.searchQuery,
    setSearchQuery: list.setSearchQuery,
    stats,
    activeGroupsCount: groups.length,
    archivedGroupsCount: archivedGroups.length,
    isLoading,
    isFetching,
    errorMessage,
    isEmptyDatabase,
    isEmptyFiltered,
    archiveModalOpen,
    openArchiveModal,
    closeArchiveModal,
    refresh,
    filtersBarProps,
    buildListSectionProps,
  };
}
