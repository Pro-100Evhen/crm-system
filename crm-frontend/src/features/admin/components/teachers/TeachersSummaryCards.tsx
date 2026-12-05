import { AlertTriangle, BookOpen, CalendarDays, GraduationCap, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { TeachersPageStats } from '@/types/admin';
import { formatTeacherHours } from '@/features/admin/lib/teacherFormatters';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';
import { motionCardIcon } from '@/styles/motion';

interface TeachersSummaryCardsProps {
  stats: TeachersPageStats;
}

export default function TeachersSummaryCards({ stats }: TeachersSummaryCardsProps) {
  const { t } = useTranslation();

  const cards = [
    {
      key: 'teachers',
      label: t('TeachersTab.stats.teachers'),
      value: stats.teachersCount,
      hint: t('TeachersTab.stats.teachersHint'),
      icon: GraduationCap,
      accent:
        'text-blue-600 bg-blue-500/10 border-blue-200 dark:text-blue-400 dark:bg-blue-400/15 dark:border-blue-400/30',
    },
    {
      key: 'groups',
      label: t('TeachersTab.stats.groups'),
      value: stats.activeGroups,
      hint: t('TeachersTab.stats.groupsHint'),
      icon: BookOpen,
      accent:
        'text-violet-600 bg-violet-500/10 border-violet-200 dark:text-violet-300 dark:bg-violet-400/15 dark:border-violet-400/30',
    },
    {
      key: 'students',
      label: t('TeachersTab.stats.students'),
      value: stats.totalStudents,
      hint: t('TeachersTab.stats.studentsHint'),
      icon: Users,
      accent:
        'text-emerald-600 bg-emerald-500/10 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-400/15 dark:border-emerald-400/30',
    },
    {
      key: 'hours',
      label: t('TeachersTab.stats.hours'),
      value: formatTeacherHours(stats.hoursThisWeek),
      hint: t('TeachersTab.stats.hoursHint'),
      icon: CalendarDays,
      accent:
        'text-indigo-600 bg-indigo-500/10 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-400/15 dark:border-indigo-400/30',
    },
  ];

  return (
    <div className='space-y-3'>
      <div className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.key} className={`group ${cardInteractive} p-4`}>
              <div className='mb-3 flex items-start justify-between gap-2'>
                <div className={`${motionCardIcon} rounded-xl border p-2.5 ${card.accent}`}>
                  <Icon size={18} />
                </div>
              </div>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${muted}`}>
                {card.label}
              </p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${textPrimary}`}>{card.value}</p>
              <p className={`mt-1 text-xs ${muted}`}>{card.hint}</p>
            </div>
          );
        })}
      </div>

      {stats.unassignedLessons > 0 ? (
        <div className='flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
          <AlertTriangle size={18} className='mt-0.5 shrink-0 text-amber-600' />
          <p>{t('TeachersTab.stats.unassignedLessons', { count: stats.unassignedLessons })}</p>
        </div>
      ) : null}
    </div>
  );
}
