import { BookOpen, Clock, GraduationCap, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { GroupsPageStats } from '@/types/admin';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';
import { motionCardIcon } from '@/styles/motion';

interface GroupsSummaryCardsProps {
  stats: GroupsPageStats;
}

export default function GroupsSummaryCards({ stats }: GroupsSummaryCardsProps) {
  const { t } = useTranslation();

  const cards = [
    {
      key: 'total',
      label: t('GroupsTab.stats.total'),
      value: stats.total,
      hint: t('GroupsTab.stats.totalHint'),
      icon: BookOpen,
      accent:
        'text-blue-600 bg-blue-500/10 border-blue-200 dark:text-blue-400 dark:bg-blue-400/15 dark:border-blue-400/30',
    },
    {
      key: 'active',
      label: t('GroupsTab.stats.active'),
      value: stats.active,
      hint: t('GroupsTab.stats.activeHint'),
      icon: GraduationCap,
      accent:
        'text-emerald-600 bg-emerald-500/10 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-400/15 dark:border-emerald-400/30',
    },
    {
      key: 'pending',
      label: t('GroupsTab.stats.pending'),
      value: stats.pending,
      hint: t('GroupsTab.stats.pendingHint'),
      icon: Clock,
      accent:
        'text-amber-600 bg-amber-500/10 border-amber-200 dark:text-amber-300 dark:bg-amber-400/15 dark:border-amber-400/30',
    },
    {
      key: 'students',
      label: t('GroupsTab.stats.students'),
      value: stats.totalStudents,
      hint: t('GroupsTab.stats.studentsHint'),
      icon: Users,
      accent:
        'text-violet-600 bg-violet-500/10 border-violet-200 dark:text-violet-300 dark:bg-violet-400/15 dark:border-violet-400/30',
    },
  ];

  return (
    <div className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.key} className={`group ${cardInteractive} p-4`}>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
                  {card.label}
                </p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${textPrimary}`}>
                  {card.value}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>{card.hint}</p>
              </div>
              <div
                className={`${motionCardIcon} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.accent}`}
              >
                <Icon size={18} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
