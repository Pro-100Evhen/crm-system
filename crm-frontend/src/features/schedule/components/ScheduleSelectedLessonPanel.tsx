import { Pencil, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { Lesson } from '@/types/schedule';
import {
  lessonNumberWithPrefix,
  lessonStatusLabel,
  lessonTitle,
  lessonTeacherName,
} from '@/utils/scheduleDisplay';
import LessonNumberBadge from './LessonNumberBadge';
import { muted, textPrimary, textSecondary } from '@/styles/theme';

interface ScheduleSelectedLessonPanelProps {
  lesson: Lesson | null;
  onEdit: (lesson: Lesson) => void;
  onDelete: (lesson: Lesson) => void;
  onClear: () => void;
}

export default function ScheduleSelectedLessonPanel({
  lesson,
  onEdit,
  onDelete,
  onClear,
}: ScheduleSelectedLessonPanelProps) {
  const { t } = useTranslation();

  if (!lesson) {
    return <p className={`text-center text-xs ${muted}`}>{t('Schedule.selectedLesson.hint')}</p>;
  }

  return (
    <div className='flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-400/25 dark:bg-blue-500/10 sm:flex-row sm:items-center sm:justify-between'>
      <div className='min-w-0'>
        <div className='flex min-w-0 items-center gap-2'>
          <LessonNumberBadge lesson={lesson} />
          <p className={`truncate font-semibold ${textPrimary}`}>{lessonTitle(lesson)}</p>
        </div>
        {lessonNumberWithPrefix(lesson) ? (
          <p className={`mt-0.5 text-xs font-semibold ${textSecondary}`}>
            {lessonNumberWithPrefix(lesson)}
          </p>
        ) : null}
        <p className={`mt-0.5 text-xs ${textSecondary}`}>
          {t('Schedule.selectedLesson.teacher', { name: lessonTeacherName(lesson) })}
        </p>
        <p className='mt-1 text-xs font-medium text-blue-700 dark:text-blue-300'>
          {lessonStatusLabel(lesson, 'admin')}
        </p>
      </div>
      <div className='flex shrink-0 flex-wrap gap-2'>
        <button
          type='button'
          onClick={() => onEdit(lesson)}
          className='inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[var(--color-surface-elevated)] px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-800/60 dark:text-blue-300 dark:hover:bg-blue-950/40'
        >
          <Pencil size={14} />
          {t('Schedule.selectedLesson.edit')}
        </button>
        <button
          type='button'
          onClick={() => void onDelete(lesson)}
          className='inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[var(--color-surface-elevated)] px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-800/60 dark:text-red-400 dark:hover:bg-red-950/40'
        >
          <Trash2 size={14} />
          {t('Schedule.selectedLesson.delete')}
        </button>
        <button
          type='button'
          onClick={onClear}
          className={`inline-flex items-center rounded-lg px-2 py-2 ${muted} transition-colors hover:text-[var(--color-text-secondary)]`}
          aria-label={t('Schedule.selectedLesson.clearSelection')}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
