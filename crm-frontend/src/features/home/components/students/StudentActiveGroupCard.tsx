import { CalendarDays, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { groupStatusClassName, groupStatusLabel } from '@/features/admin/lib/adminFormatters';
import { groupFillPercent } from '@/features/admin/lib/teacherFormatters';
import { motionProgress } from '@/styles/motion';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';

import type { StudentHomeGroupPreview } from './studentHomeTypes';

interface StudentActiveGroupCardProps {
  group: StudentHomeGroupPreview;
  onOpenSchedule: (group: StudentHomeGroupPreview) => void;
}

export default function StudentActiveGroupCard({
  group,
  onOpenSchedule,
}: StudentActiveGroupCardProps) {
  const { t } = useTranslation();
  const status = group.status ?? 'active';
  const studentsCount = group.studentsCount ?? 0;
  const maxStudents = group.maxStudents ?? 0;
  const fillPercent = groupFillPercent(studentsCount, maxStudents);
  const canOpenSchedule = status === 'active';

  return (
    <div className={`${cardInteractive} min-w-0 p-4`}>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <div className='mb-2 flex items-center gap-2'>
            <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300'>
              <Users size={16} aria-hidden />
            </div>
            <p className='text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
              {t('Home.studentDashboard.activeGroup')}
            </p>
          </div>
          <h3 className={`truncate text-base font-semibold ${textPrimary}`}>{group.name}</h3>
          {maxStudents > 0 ? (
            <p className={`mt-1 text-xs ${muted}`}>
              {t('TeachersTab.group.students', {
                count: studentsCount,
                max: maxStudents,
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

      <div className='mt-4 space-y-3'>
        {maxStudents > 0 ? (
          <div>
            <div className='mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500'>
              <span>{t('TeachersTab.group.fill')}</span>
              <span className='shrink-0 tabular-nums'>{fillPercent}%</span>
            </div>
            <p className='mb-1.5 text-[10px] text-slate-400'>{t('TeachersTab.group.fillHint')}</p>
            <div className='h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[var(--color-surface-muted)]'>
              <div
                className={`h-full rounded-full bg-blue-600 ${motionProgress}`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className='mt-4'>
        <button
          type='button'
          onClick={() => onOpenSchedule(group)}
          disabled={!canOpenSchedule}
          className='inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white'
        >
          <CalendarDays size={14} />
          {t('TeachersTab.btn')}
        </button>
      </div>
    </div>
  );
}
