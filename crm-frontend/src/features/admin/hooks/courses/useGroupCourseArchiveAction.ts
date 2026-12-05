import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { GroupCourseArchiveConfirmModalProps } from '@/features/admin/components/courses/GroupCourseArchiveConfirmModal';
import type { AdminGroupCourse } from '@/types/courses';
import { getApiErrorMessage } from '@/errors';
import { useArchiveAdminGroupCourse } from '@/hooks/queries/useAdminArchivedGroupCourses';
import { notify } from '@/utils/notify';

export function useGroupCourseArchiveAction() {
  const { t } = useTranslation();
  const archiveMutation = useArchiveAdminGroupCourse();
  const [target, setTarget] = useState<AdminGroupCourse | null>(null);

  const requestArchive = useCallback((groupCourse: AdminGroupCourse) => {
    setTarget(groupCourse);
  }, []);

  const cancelArchive = useCallback(() => {
    setTarget(null);
  }, []);

  const confirmArchive = useCallback(async () => {
    if (!target) {
      return;
    }

    try {
      await archiveMutation.mutateAsync(target.id);
      notify(
        t('CoursesTab.groupCourse.archiveSuccess', {
          group: target.group?.name ?? '',
        }),
        'success',
      );
      setTarget(null);
    } catch (error) {
      notify(getApiErrorMessage(error, t('CoursesTab.groupCourse.archiveError')), 'error');
    }
  }, [archiveMutation, target, t]);

  const modalProps: GroupCourseArchiveConfirmModalProps = {
    groupCourse: target,
    loading: archiveMutation.isPending,
    onClose: cancelArchive,
    onConfirm: () => void confirmArchive(),
  };

  return {
    modalProps,
    requestArchive,
  };
}
