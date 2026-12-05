import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronRight, Clock3, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import { sortTopTeachers, topTeacherMetricValue } from '@/features/admin/lib/topTeachersSort';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import type { DashboardTopTeacher, TopTeachersSortBy } from '@/types/admin';
import { card } from '@/styles/theme';

interface DashboardTopTeachersProps {
  teachers: DashboardTopTeacher[];
}

const SORT_HINT_KEYS: Record<TopTeachersSortBy, string> = {
  groups: 'Admin.dashboard.topTeachersHintGroups',
  weekly_hours: 'Admin.dashboard.topTeachersHintWeeklyHours',
  monthly_hours: 'Admin.dashboard.topTeachersHintMonthlyHours',
};

const SORT_FOOTNOTE_KEYS: Record<TopTeachersSortBy, string> = {
  groups: 'Admin.dashboard.topTeachersFootnoteGroups',
  weekly_hours: 'Admin.dashboard.topTeachersFootnoteWeeklyHours',
  monthly_hours: 'Admin.dashboard.topTeachersFootnoteMonthlyHours',
};

export default function DashboardTopTeachers({ teachers }: DashboardTopTeachersProps) {
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState<TopTeachersSortBy>('weekly_hours');

  const sortOptions = useMemo(
    () => [
      { value: 'groups', label: t('Admin.dashboard.topTeachersSortGroups') },
      { value: 'weekly_hours', label: t('Admin.dashboard.topTeachersSortWeeklyHours') },
      { value: 'monthly_hours', label: t('Admin.dashboard.topTeachersSortMonthlyHours') },
    ],
    [t],
  );

  const rankedTeachers = useMemo(() => sortTopTeachers(teachers, sortBy), [teachers, sortBy]);

  const formatMetric = (teacher: DashboardTopTeacher) => {
    const value = topTeacherMetricValue(teacher, sortBy);

    if (sortBy === 'groups') {
      return t('Admin.dashboard.topTeachersMetricGroups', { count: value });
    }

    return t('Admin.dashboard.topTeachersMetricHours', { hours: value });
  };

  return (
    <section className={`${card} p-5`}>
      <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <div className='min-w-0'>
          <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
            {t('Admin.dashboard.topTeachersTitle')}
          </h3>
          <p className='text-xs text-[var(--color-text-muted)]'>{t(SORT_HINT_KEYS[sortBy])}</p>
        </div>
        <Link
          to={ADMIN_ROUTES.teachers}
          className='inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Admin.dashboard.viewAllTeachers')}
          <ChevronRight size={14} />
        </Link>
      </div>

      <div className='mb-4'>
        <Select
          label={t('Admin.dashboard.topTeachersSortLabel')}
          value={sortBy}
          onChange={(value) => setSortBy((value || 'weekly_hours') as TopTeachersSortBy)}
          options={sortOptions}
          clearable={false}
        />
      </div>

      {rankedTeachers.length === 0 ? (
        <p className='rounded-lg border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-4 py-8 text-center text-sm text-[var(--color-text-muted)]'>
          {t('Admin.dashboard.noTeachers')}
        </p>
      ) : (
        <div className='space-y-3'>
          {rankedTeachers.map((teacher, index) => (
            <div
              key={teacher.id}
              className='flex items-center gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3'
            >
              <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-sm font-bold text-violet-700 dark:text-violet-300'>
                {index + 1}
              </div>
              <div className='min-w-0 flex-1'>
                <p className='truncate font-medium text-[var(--color-text-primary)]'>
                  {teacher.name}
                </p>
                <p className='truncate text-xs text-[var(--color-text-muted)]'>
                  {teacher.specialization || t('Admin.dashboard.badges.defaultTeacher')}
                </p>
              </div>
              <div className='flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)]'>
                {sortBy === 'groups' ? (
                  <Users size={14} className='text-[var(--color-text-muted)]' />
                ) : (
                  <Clock3 size={14} className='text-[var(--color-text-muted)]' />
                )}
                {formatMetric(teacher)}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className='mt-4 flex items-center gap-2 rounded-lg border border-blue-200/70 bg-blue-50/70 px-3 py-2 text-xs text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/10 dark:text-blue-300'>
        <Briefcase size={14} />
        {t(SORT_FOOTNOTE_KEYS[sortBy])}
      </div>
    </section>
  );
}
