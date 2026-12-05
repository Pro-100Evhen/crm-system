import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import CourseColorPicker from '@/features/admin/components/courses/CourseColorPicker';
import { resolveLessonCourseColor } from '@/utils/scheduleDisplay';
import type { Lesson } from '@/types/schedule';
import { useUpdateAdminCourse } from '@/hooks/queries/useAdminCourseMutations';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { card, muted, textSecondary } from '@/styles/theme';

interface ScheduleCourseColorEditorProps {
  lesson: Lesson;
}

export default function ScheduleCourseColorEditor({ lesson }: ScheduleCourseColorEditorProps) {
  const { t } = useTranslation();
  const updateMutation = useUpdateAdminCourse();
  const courseId = lesson.course?.id ?? lesson.course_id;
  const currentColor = resolveLessonCourseColor(lesson);

  const handleColorChange = async (color: string) => {
    if (!courseId || color === currentColor || updateMutation.isPending) {
      return;
    }

    try {
      await updateMutation.mutateAsync({
        courseId,
        payload: { color },
      });
      notify(t('Schedule.courseColor.updated'), 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, t('Schedule.courseColor.error')), 'error');
    }
  };

  return (
    <div className={`mt-3 ${card} p-3`}>
      <div className='flex items-center justify-between gap-2'>
        <p className={`text-xs font-semibold ${textSecondary}`}>
          {t('Schedule.courseColor.label')}
        </p>
        {updateMutation.isPending ? (
          <Loader2 size={14} className={`animate-spin ${muted}`} />
        ) : null}
      </div>
      <p className={`mt-1 text-[11px] ${muted}`}>{t('Schedule.courseColor.hint')}</p>
      <div className='mt-2'>
        <CourseColorPicker
          value={currentColor}
          onChange={(color) => void handleColorChange(color)}
          disabled={updateMutation.isPending}
          size='sm'
        />
      </div>
    </div>
  );
}
