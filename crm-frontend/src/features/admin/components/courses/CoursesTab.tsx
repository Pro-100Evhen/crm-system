import { useTranslation } from 'react-i18next';
import { Archive, Plus, RefreshCw } from 'lucide-react';

import EmptyState from '@/components/EmptyState';
import AdminPageHeader, {
  AdminPrimaryAction,
} from '@/features/admin/components/shared/AdminPageHeader.tsx';
import ArchivedGroupCoursesModal from '@/features/admin/components/courses/ArchivedGroupCoursesModal';
import CourseFormModal from '@/features/admin/components/courses/CourseFormModal';
import CoursesFilters from '@/features/admin/components/courses/CoursesFilters.tsx';
import CoursesStatisticCards from '@/features/admin/components/courses/CoursesStatisticCards.tsx';
import CoursesList from '@/features/admin/components/courses/CoursesList.tsx';
import CourseDeleteConfirmModal from '@/features/admin/components/courses/CourseDeleteConfirmModal';
import GroupCourseArchiveConfirmModal from '@/features/admin/components/courses/GroupCourseArchiveConfirmModal';
import { useCourseCreateModal } from '@/features/admin/hooks/courses/useCourseCreateModal.ts';
import { useCourseDeleteAction } from '@/features/admin/hooks/courses/useCourseDeleteAction';
import { useCourseEditModal } from '@/features/admin/hooks/courses/useCourseEditModal';
import { useCoursesPage } from '@/features/admin/hooks/courses/useCoursesPage.ts';
import { useGroupCourseArchiveAction } from '@/features/admin/hooks/courses/useGroupCourseArchiveAction';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { btnSecondary } from '@/styles/theme.ts';

export default function CoursesTab() {
  const { t } = useTranslation();
  const page = useCoursesPage();
  const createModal = useCourseCreateModal(page.courses);
  const editModal = useCourseEditModal(page.courses);
  const archiveAction = useGroupCourseArchiveAction();
  const deleteAction = useCourseDeleteAction();

  return (
    <div className='space-y-6'>
      <AdminPageHeader
        title={t('CoursesTab.title')}
        subtitle={t('CoursesTab.subtitle')}
        searchQuery={page.searchQuery}
        onSearchChange={page.setSearchQuery}
        searchPlaceholder={t('CoursesTab.searchPlaceholder')}
        action={
          <div className='flex flex-wrap items-center justify-end gap-2'>
            <button
              type='button'
              onClick={page.openArchiveModal}
              className={`${btnSecondary} text-xs`}
            >
              <Archive size={16} />
              {t('CoursesTab.archive.open')}
              {page.archivedGroupCoursesCount > 0 ? (
                <span className='ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'>
                  {page.archivedGroupCoursesCount}
                </span>
              ) : null}
            </button>
            <AdminPrimaryAction onClick={createModal.openCreate} icon={<Plus size={16} />}>
              {t('CoursesTab.createGroup')}
            </AdminPrimaryAction>
            <button type='button' onClick={page.refresh} className={`${btnSecondary} text-xs`}>
              <RefreshCw size={16} className={page.isFetching ? 'animate-spin' : undefined} />
              {t('CoursesTab.refresh')}
            </button>
          </div>
        }
      />

      {page.isLoading ? (
        <SkeletonLayout variant='teachers-list' />
      ) : (
        <>
          <CoursesStatisticCards stats={page.stats} />

          {page.courses.length === 0 ? (
            <EmptyState
              title={t('CoursesTab.emptyTitle')}
              description={t('CoursesTab.emptyDescription')}
            />
          ) : (
            <div className='space-y-4'>
              <CoursesFilters {...page.filtersProps} />

              {page.filteredCourses.length === 0 ? (
                <div className='space-y-4'>
                  <EmptyState
                    title={t('CoursesTab.emptyFilterTitle')}
                    description={t('CoursesTab.emptyFilterDescription')}
                  />
                  <div className='flex justify-center'>
                    <button
                      type='button'
                      onClick={page.filtersProps.onClearFilters}
                      className={`${btnSecondary} text-sm`}
                    >
                      {t('CoursesTab.filters.clear')}
                    </button>
                  </div>
                </div>
              ) : (
                <CoursesList
                  courses={page.filteredCourses}
                  expandedCourseId={page.expandedCourseId}
                  onToggleCourse={page.toggleCourse}
                  onEditCourse={editModal.openEdit}
                  onDeleteCourse={deleteAction.requestDelete}
                  onArchiveGroupCourse={archiveAction.requestArchive}
                />
              )}
            </div>
          )}
        </>
      )}

      <CourseFormModal {...createModal.modalProps} />
      <CourseFormModal {...editModal.modalProps} />
      <CourseDeleteConfirmModal {...deleteAction.modalProps} />
      <GroupCourseArchiveConfirmModal {...archiveAction.modalProps} />
      <ArchivedGroupCoursesModal open={page.archiveModalOpen} onClose={page.closeArchiveModal} />
    </div>
  );
}
