import { AlertCircle, Archive, RefreshCw, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import AddTeacherModal from '@/features/admin/components/teachers/AddTeacherModal';
import ArchivedGroupsModal from '@/features/admin/components/teachers/ArchivedGroupsModal';
import TeachersFiltersBar from '@/features/admin/components/teachers/TeachersFiltersBar';
import TeachersList from '@/features/admin/components/teachers/TeachersList';
import TeachersMetricsLegend from '@/features/admin/components/teachers/TeachersMetricsLegend';
import TeachersSummaryCards from '@/features/admin/components/teachers/TeachersSummaryCards';
import AdminPageHeader, {
  AdminPrimaryAction,
} from '@/features/admin/components/shared/AdminPageHeader';
import { useTeachersPage } from '@/features/admin/hooks/useTeachersPage';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { btnSecondary } from '@/styles/theme';

export default function TeachersPage() {
  const { t } = useTranslation();
  const page = useTeachersPage();

  return (
    <div className='min-w-0 space-y-6'>
      <AdminPageHeader
        title={t('TeachersTab.groups')}
        subtitle={t('TeachersTab.subtitle')}
        searchQuery={page.searchQuery}
        onSearchChange={page.setSearchQuery}
        searchPlaceholder={t('TeachersTab.searchPlaceholder')}
        action={
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={page.openArchiveModal}
              className={`${btnSecondary} text-xs`}
            >
              <Archive size={16} />
              {t('TeachersTab.archive.open')}
              {page.archivedGroupsCount > 0 ? (
                <span className='rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-700'>
                  {page.archivedGroupsCount}
                </span>
              ) : null}
            </button>
            <button
              type='button'
              onClick={page.refresh}
              disabled={page.isLoading}
              className={`${btnSecondary} text-xs`}
            >
              <RefreshCw size={16} className={page.isRefreshing ? 'animate-spin' : undefined} />
              {t('TeachersTab.refresh')}
            </button>
            <AdminPrimaryAction icon={<UserPlus size={16} />} onClick={page.openCreateModal}>
              {t('TeachersTab.ADD')}
            </AdminPrimaryAction>
          </div>
        }
      />

      {page.errorMessage ? (
        <div className='flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700'>
          <AlertCircle size={20} />
          <span className='text-sm font-medium'>{page.errorMessage}</span>
        </div>
      ) : null}

      {page.isLoading ? (
        <SkeletonLayout variant='teachers-list' />
      ) : (
        <>
          <TeachersSummaryCards stats={page.stats} />

          <TeachersMetricsLegend />

          <TeachersFiltersBar
            groupFilter={page.groupFilter}
            onGroupFilterChange={page.setGroupFilter}
            sort={page.sort}
            onSortChange={page.setSort}
            resultCount={page.filteredTeachers.length}
          />

          <TeachersList
            teachers={page.filteredTeachers}
            expandedTeacherId={page.expandedTeacherId}
            onToggleTeacher={page.toggleTeacher}
            onOpenSchedule={page.openTeacherSchedule}
          />
        </>
      )}

      <AddTeacherModal
        open={page.createModalOpen}
        loading={page.createLoading}
        form={page.createForm}
        onClose={page.closeCreateModal}
        onSubmit={() => void page.submitCreateTeacher()}
      />

      <ArchivedGroupsModal open={page.archiveModalOpen} onClose={page.closeArchiveModal} />
    </div>
  );
}
