import { BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { groupStatusClassName, groupStatusLabel } from '@/features/admin/lib/adminFormatters';
import { motionProgress } from '@/styles/motion';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';

import type { StudentHomeCoursePreview } from './studentHomeTypes';

interface StudentActiveCourseCardProps {
  course: StudentHomeCoursePreview;
}

export default function StudentActiveCourseCard({ course }: StudentActiveCourseCardProps) {
  const { t } = useTranslation();
  const status = course.status ?? 'active';
  const progress = course.progress ?? 0;
  const lessonsCompleted = course.lessonsCompleted ?? 0;
  const lessonsTotal = course.lessonsTotal ?? 0;

  return (
    <div className={`${cardInteractive} min-w-0 p-4`}>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <div className='mb-2 flex items-center gap-2'>
            <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300'>
              <BookOpen size={16} aria-hidden />
            </div>
            <p className='text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
              {t('Home.studentDashboard.activeCourse')}
            </p>
          </div>
          <h3 className={`truncate text-base font-semibold ${textPrimary}`}>{course.name}</h3>
          {lessonsTotal > 0 ? (
            <p className={`mt-1 text-xs ${muted}`}>
              {t('Home.studentDashboard.lessonsProgress', {
                completed: lessonsCompleted,
                total: lessonsTotal,
              })}
            </p>
          ) : null}
        </div>
        <span
          className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupStatusClassName(status)}`}
        >
          {groupStatusLabel(status, t)}
        </span>
      </div>

      <div className='mt-4'>
        <div className='mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500'>
          <span>{t('TeachersTab.group.progress')}</span>
          <span className='shrink-0 tabular-nums'>{progress}%</span>
        </div>
        <p className='mb-1.5 text-[10px] text-slate-400'>{t('TeachersTab.group.progressHint')}</p>
        <div className='h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[var(--color-surface-muted)]'>
          <div
            className={`h-full rounded-full bg-emerald-500 ${motionProgress}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
