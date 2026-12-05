import { useTranslation } from 'react-i18next';

import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/ui/Pagination';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import GroupsTable from '@/features/admin/components/groups/GroupsTable';
import type { AdminGroup, GroupsListPagination } from '@/types/admin';
import { btnSecondary } from '@/styles/theme';

export interface GroupsListSectionProps {
  groups: AdminGroup[];
  pagination: GroupsListPagination;
  isLoading: boolean;
  isEmptyFiltered: boolean;
  expandedGroupId: number | null;
  onToggleExpand: (groupId: number) => void;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
  rowActions: GroupRowActions;
  showGroupActions?: boolean;
}

export default function GroupsListSection(props: GroupsListSectionProps) {
  const {
    groups,
    pagination,
    isLoading,
    isEmptyFiltered,
    expandedGroupId,
    onToggleExpand,
    onPageChange,
    onClearFilters,
    rowActions,
    showGroupActions = true,
  } = props;
  const { t } = useTranslation();

  if (isEmptyFiltered) {
    return (
      <div className='space-y-4'>
        <EmptyState
          title={t('GroupsTab.emptyFilterTitle')}
          description={t('GroupsTab.emptyFilterDescription')}
        />
        <div className='flex justify-center'>
          <button type='button' onClick={onClearFilters} className={`${btnSecondary} text-sm`}>
            {t('GroupsTab.filters.clear')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      <GroupsTable
        groups={groups}
        rowActions={rowActions}
        expandedGroupId={expandedGroupId}
        onToggleExpand={onToggleExpand}
        showGroupActions={showGroupActions}
      />
      <Pagination
        page={pagination.page}
        lastPage={pagination.lastPage}
        total={pagination.total}
        loading={isLoading}
        onPageChange={onPageChange}
        totalLabel={t('GroupsTab.paginationTotal')}
      />
    </div>
  );
}
