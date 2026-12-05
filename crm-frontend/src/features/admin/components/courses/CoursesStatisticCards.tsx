import { Archive, BookOpen, CheckCircle2, GraduationCap, Layers } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CoursesStatisticCardsProps as CoursesStats } from '@/types/courses';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';
import { motionCardIcon } from '@/styles/motion';

interface CoursesStatisticCardsComponentProps {
  stats: CoursesStats;
}

export default function CoursesStatisticCards({ stats }: CoursesStatisticCardsComponentProps) {
  const { t } = useTranslation();

  const cards = useMemo(
    () => [
      {
        key: 'templates_total',
        label: t('CoursesTab.stats.total'),
        value: stats.templates_total,
        hint: t('CoursesTab.stats.totalHint'),
        icon: BookOpen,
        accent:
          'text-blue-600 bg-blue-500/10 border-blue-200 dark:text-blue-400 dark:bg-blue-400/15 dark:border-blue-400/30',
      },
      {
        key: 'group_courses_active',
        label: t('CoursesTab.stats.active'),
        value: stats.group_courses_active,
        hint: t('CoursesTab.stats.activeHint'),
        icon: GraduationCap,
        accent:
          'text-emerald-600 bg-emerald-500/10 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-400/15 dark:border-emerald-400/30',
      },
      {
        key: 'group_courses_archived',
        label: t('CoursesTab.stats.archived'),
        value: stats.group_courses_archived,
        hint: t('CoursesTab.stats.archivedHint'),
        icon: Archive,
        accent:
          'text-amber-600 bg-amber-500/10 border-amber-200 dark:text-amber-300 dark:bg-amber-400/15 dark:border-amber-400/30',
      },
      {
        key: 'ready_for_archive',
        label: t('CoursesTab.stats.readyForArchive'),
        value: stats.ready_for_archive,
        hint: t('CoursesTab.stats.readyForArchiveHint'),
        icon: CheckCircle2,
        accent:
          'text-violet-600 bg-violet-500/10 border-violet-200 dark:text-violet-300 dark:bg-violet-400/15 dark:border-violet-400/30',
      },
      {
        key: 'with_groups',
        label: t('CoursesTab.stats.withGroups'),
        value: stats.with_groups,
        hint: t('CoursesTab.stats.withGroupsHint'),
        icon: Layers,
        accent:
          'text-[var(--color-text-secondary)] bg-[var(--color-surface-muted)] border-[var(--color-border)]',
      },
    ],
    [stats, t],
  );

  return (
    <div className='grid grid-cols-2 gap-3 xl:grid-cols-5'>
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.key} className={`group ${cardInteractive} p-4`}>
            <div className='mb-3 flex items-center justify-between gap-2'>
              <div className={`${motionCardIcon} rounded-xl border p-2.5 ${card.accent}`}>
                <Icon size={18} />
              </div>
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${muted}`}>
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${textPrimary}`}>{card.value}</p>
            <p className={`mt-1 text-xs leading-relaxed ${muted}`}>{card.hint}</p>
          </article>
        );
      })}
    </div>
  );
}
