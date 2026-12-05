import { useTranslation } from 'react-i18next';

import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import type { AdminCourse } from '@/types/courses';

export interface CourseDeleteConfirmModalProps {
  course: AdminCourse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function CourseDeleteConfirmModal({
  course,
  loading = false,
  onClose,
  onConfirm,
}: CourseDeleteConfirmModalProps) {
  const { t } = useTranslation();

  if (!course) {
    return null;
  }

  return (
    <SettingsConfirmationModal
      isOpen
      onClose={onClose}
      onConfirm={() => {
        if (!loading) {
          onConfirm();
        }
      }}
      title={t('CoursesTab.deleteCourse.title')}
      message={
        <>
          {t('CoursesTab.deleteCourse.message', { name: course.name })}
          <p className='mt-2 text-xs text-slate-400'>{t('CoursesTab.deleteCourse.hint')}</p>
        </>
      }
    />
  );
}
