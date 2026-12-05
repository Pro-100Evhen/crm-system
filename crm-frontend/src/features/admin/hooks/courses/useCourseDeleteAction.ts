import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CourseDeleteConfirmModalProps } from '@/features/admin/components/courses/CourseDeleteConfirmModal';
import { courseCanDelete } from '@/features/admin/lib/courseDelete';
import type { AdminCourse } from '@/types/courses';
import { getApiErrorMessage } from '@/errors';
import { useDeleteAdminCourse } from '@/hooks/queries/useAdminCourseMutations';
import { notify } from '@/utils/notify';

export function useCourseDeleteAction() {
  const { t } = useTranslation();
  const deleteMutation = useDeleteAdminCourse();
  const [courseToDelete, setCourseToDelete] = useState<AdminCourse | null>(null);

  const requestDelete = useCallback(
    (course: AdminCourse) => {
      if (!courseCanDelete(course)) {
        notify(t('CoursesTab.deleteCourse.blockedHint'), 'error');
        return;
      }

      setCourseToDelete(course);
    },
    [t],
  );

  const cancelDelete = useCallback(() => {
    if (!deleteMutation.isPending) {
      setCourseToDelete(null);
    }
  }, [deleteMutation.isPending]);

  const confirmDelete = useCallback(async () => {
    if (!courseToDelete) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(courseToDelete.id);
      notify(t('CoursesTab.deleteCourse.success', { name: courseToDelete.name }), 'success');
      setCourseToDelete(null);
    } catch (deleteError) {
      notify(getApiErrorMessage(deleteError, t('CoursesTab.deleteCourse.error')), 'error');
    }
  }, [courseToDelete, deleteMutation, t]);

  const modalProps: CourseDeleteConfirmModalProps = {
    course: courseToDelete,
    loading: deleteMutation.isPending,
    onClose: cancelDelete,
    onConfirm: () => void confirmDelete(),
  };

  return {
    modalProps,
    requestDelete,
  };
}
