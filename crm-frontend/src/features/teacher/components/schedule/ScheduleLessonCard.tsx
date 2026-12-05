import { ChevronRight, ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import LessonNumberBadge from '@/features/schedule/components/LessonNumberBadge';
import TodayBadge from '@/features/teacher/components/schedule/TodayBadge';
import type { Lesson } from '@/types/schedule';
import {
  formatLessonRange,
  lessonNumberWithPrefix,
  lessonStatusClasses,
  lessonStatusLabel,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import { card } from '@/styles/theme';

interface ScheduleLessonCardProps {
  lesson: Lesson;
  onOpenJournal: (lesson: Lesson) => void;
  variant?: 'compact' | 'timeline';
  showTodayBadge?: boolean;
}

export default function ScheduleLessonCard({
  lesson,
  onOpenJournal,
  variant = 'timeline',
  showTodayBadge = false,
}: ScheduleLessonCardProps) {
  const { t } = useTranslation();
  const prefix = lessonNumberWithPrefix(lesson);
  const journalButtonClassName =
    variant === 'compact'
      ? 'inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/40'
      : 'inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/40';

  if (variant === 'compact') {
    return (
      <article
        className={`${card} flex flex-col gap-3 p-4 transition-colors hover:border-blue-200 dark:hover:border-blue-700`}
      >
        <div className='min-w-0 flex-1'>
          <div className='flex items-center gap-2'>
            <LessonNumberBadge lesson={lesson} />
            {showTodayBadge ? <TodayBadge /> : null}
          </div>
          <h3 className='mt-2 truncate font-semibold text-slate-900 dark:text-slate-100'>
            {lessonTitle(lesson)}
          </h3>
          <p className='mt-1 text-sm text-slate-500 dark:text-slate-400'>
            {formatLessonRange(lesson.start_time, lesson.end_time)}
          </p>
        </div>
        <span
          className={`inline-block w-fit rounded-full border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${lessonStatusClasses(lesson)}`}
        >
          {lessonStatusLabel(lesson, 'teacher')}
        </span>
        <button
          type='button'
          onClick={() => onOpenJournal(lesson)}
          className={journalButtonClassName}
        >
          <ClipboardList size={16} />
          {t('TeacherSchedule.journal')}
          <ChevronRight size={16} />
        </button>
      </article>
    );
  }

  return (
    <article
      className={`relative ${card} p-5 transition-colors hover:border-blue-200 dark:hover:border-blue-700`}
    >
      <span className='absolute -left-[2.45rem] top-6 h-3 w-3 rounded-full bg-blue-600 ring-4 ring-slate-50 dark:ring-slate-950' />
      <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-start'>
        <div className='min-w-0'>
          <div className='flex min-w-0 items-center gap-2'>
            <LessonNumberBadge lesson={lesson} />
            <h3 className='truncate text-lg font-semibold text-slate-900 dark:text-slate-100'>
              {lessonTitle(lesson)}
            </h3>
          </div>
          {prefix ? (
            <p className='mt-1 text-xs font-semibold text-slate-600 dark:text-slate-400'>
              {prefix}
            </p>
          ) : null}
          <p className='mt-1 text-sm text-slate-500 dark:text-slate-400'>
            {formatLessonRange(lesson.start_time, lesson.end_time)}
          </p>
          <span
            className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${lessonStatusClasses(lesson)}`}
          >
            {lessonStatusLabel(lesson, 'teacher')}
          </span>
        </div>
        <button
          type='button'
          onClick={() => onOpenJournal(lesson)}
          className={journalButtonClassName}
        >
          <ClipboardList size={16} />
          {t('TeacherSchedule.journal')}
          <ChevronRight size={16} />
        </button>
      </div>
    </article>
  );
}
