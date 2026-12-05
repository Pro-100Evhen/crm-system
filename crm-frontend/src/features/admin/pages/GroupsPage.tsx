import { useMemo } from 'react';
import { Archive, Plus, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { userIsManagerOnly } from '@/lib/roleAccess';

import EmptyState from '@/components/EmptyState';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import ArchivedGroupsModal from '@/features/admin/components/teachers/ArchivedGroupsModal';
import GroupArchiveConfirmModal from '@/features/admin/components/groups/GroupArchiveConfirmModal';
import GroupDeleteConfirmModal from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import GroupsArchiveHint from '@/features/admin/components/groups/GroupsArchiveHint';
import GroupsFiltersBar from '@/features/admin/components/groups/GroupsFiltersBar';
import GroupsListSection from '@/features/admin/components/groups/GroupsListSection';
import GroupsSummaryCards from '@/features/admin/components/groups/GroupsSummaryCards';
import GroupFormModal from '@/features/admin/components/groups/GroupFormModal';
import AdminPageHeader, {
  AdminPrimaryAction,
} from '@/features/admin/components/shared/AdminPageHeader';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import { useGroupArchiveAction } from '@/features/admin/hooks/useGroupArchiveAction';
import { useGroupDeleteAction } from '@/features/admin/hooks/useGroupDeleteAction';
import { useGroupFormModal } from '@/features/admin/hooks/useGroupFormModal';
import { useGroupLessonPlanning } from '@/features/admin/hooks/useGroupLessonPlanning';
import { useGroupsPage } from '@/features/admin/hooks/useGroupsPage';
import LessonFormModal from '@/features/schedule/components/LessonFormModal';
import { btnSecondary } from '@/styles/theme';

export default function GroupsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const managerOnly = userIsManagerOnly(user);
  const page = useGroupsPage();
  const groupForm = useGroupFormModal();
  const lessonPlanning = useGroupLessonPlanning();
  const archiveAction = useGroupArchiveAction();
  const deleteAction = useGroupDeleteAction();

  const rowActions = useMemo(
    () => ({
      onPlanLessons: lessonPlanning.open,
      onEdit: groupForm.openEdit,
      onArchive: archiveAction.requestArchive,
      onDelete: deleteAction.requestDelete,
      actionsDisabled: archiveAction.modalProps.loading || deleteAction.modalProps.loading,
    }),
    [
      lessonPlanning.open,
      groupForm.openEdit,
      archiveAction.requestArchive,
      deleteAction.requestDelete,
      archiveAction.modalProps.loading,
      deleteAction.modalProps.loading,
    ],
  );

  const listSectionProps = page.buildListSectionProps(rowActions, !managerOnly);

  return (
    <div className='min-w-0 space-y-6'>
      <AdminPageHeader
        title={t('GroupsTab.title')}
        subtitle={t('GroupsTab.subtitle', { count: page.activeGroupsCount })}
        searchQuery={page.searchQuery}
        onSearchChange={page.setSearchQuery}
        searchPlaceholder={t('GroupsTab.searchPlaceholder')}
        action={
          <div className='flex flex-wrap items-center justify-end gap-2'>
            {!managerOnly ? (
              <>
                <button
                  type='button'
                  onClick={page.openArchiveModal}
                  className={`${btnSecondary} text-xs`}
                >
                  <Archive size={16} />
                  {t('TeachersTab.archive.open')}
                  {page.archivedGroupsCount > 0 ? (
                    <span className='ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'>
                      {page.archivedGroupsCount}
                    </span>
                  ) : null}
                </button>
                <AdminPrimaryAction onClick={groupForm.openCreate} icon={<Plus size={16} />}>
                  {t('GroupsTab.createGroup')}
                </AdminPrimaryAction>
              </>
            ) : null}
            <button type='button' onClick={page.refresh} className={`${btnSecondary} text-xs`}>
              <RefreshCw size={16} className={page.isFetching ? 'animate-spin' : undefined} />
              {t('GroupsTab.refresh')}
            </button>
          </div>
        }
      />

      <GroupsArchiveHint />

      {page.errorMessage ? <AdminQueryErrorBanner message={page.errorMessage} /> : null}

      {page.isLoading ? (
        <SkeletonLayout variant='teachers-list' />
      ) : (
        <>
          <GroupsSummaryCards stats={page.stats} />

          {page.isEmptyDatabase ? (
            <EmptyState
              title={t('GroupsTab.emptyTitle')}
              description={t('GroupsTab.emptyDescription')}
            />
          ) : (
            <div className='space-y-4'>
              <GroupsFiltersBar {...page.filtersBarProps} />

              <GroupsListSection {...listSectionProps} />
            </div>
          )}
        </>
      )}

      <GroupArchiveConfirmModal {...archiveAction.modalProps} />

      <GroupDeleteConfirmModal {...deleteAction.modalProps} />

      <ArchivedGroupsModal open={page.archiveModalOpen} onClose={page.closeArchiveModal} />

      <LessonFormModal {...lessonPlanning.lessonModalProps} />

      <GroupFormModal {...groupForm.modalProps} />
    </div>
  );
}
