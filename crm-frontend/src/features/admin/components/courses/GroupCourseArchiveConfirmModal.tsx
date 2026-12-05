import { useTranslation } from 'react-i18next';

import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import type { AdminGroupCourse } from '@/types/courses';

export interface GroupCourseArchiveConfirmModalProps {
  groupCourse: AdminGroupCourse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function GroupCourseArchiveConfirmModal({
  groupCourse,
  loading = false,
  onClose,
  onConfirm,
}: GroupCourseArchiveConfirmModalProps) {
  const { t } = useTranslation();

  if (!groupCourse) {
    return null;
  }

  const groupName = groupCourse.group?.name ?? `#${groupCourse.group_id}`;

  return (
    <SettingsConfirmationModal
      isOpen
      onClose={onClose}
      onConfirm={() => {
        if (!loading) {
          onConfirm();
        }
      }}
      title={t('CoursesTab.groupCourse.archiveTitle')}
      message={
        <>
          {t('CoursesTab.groupCourse.archiveMessage', { group: groupName })}
          {groupCourse.has_cancelled_lessons ? (
            <p className='mt-2 text-xs text-amber-700'>
              {t('CoursesTab.groupCourse.archiveCancelledHint')}
            </p>
          ) : null}
          {!groupCourse.is_ready_for_archive ? (
            <p className='mt-2 text-xs text-amber-700'>
              {t('CoursesTab.groupCourse.archiveNotReadyHint')}
            </p>
          ) : null}
        </>
      }
    />
  );
}
