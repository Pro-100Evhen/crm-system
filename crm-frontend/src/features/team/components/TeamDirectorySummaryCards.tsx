import { useTranslation } from 'react-i18next';

import type { TeamDirectoryOnlineFilter, TeamDirectorySummary } from '@/types/teamDirectory';
import { cardClickable, muted, textPrimary } from '@/styles/theme';

interface TeamDirectorySummaryCardsProps {
  summary: TeamDirectorySummary;
  onlineFilter: TeamDirectoryOnlineFilter | '';
  reachableOnly: boolean;
  onClearFilters: () => void;
  onOnlineFilterChange: (value: TeamDirectoryOnlineFilter | '') => void;
  onReachableOnlyChange: (value: boolean) => void;
}

export default function TeamDirectorySummaryCards({
  summary,
  onlineFilter,
  reachableOnly,
  onClearFilters,
  onOnlineFilterChange,
  onReachableOnlyChange,
}: TeamDirectorySummaryCardsProps) {
  const { t } = useTranslation();

  const cards = [
    {
      key: 'total',
      label: t('TeamDirectory.summaryTotal'),
      value: summary.total,
      valueClass: textPrimary,
      active: false,
      onClick: onClearFilters,
    },
    {
      key: 'online',
      label: t('TeamDirectory.summaryOnline'),
      value: summary.online,
      valueClass: 'text-emerald-600 dark:text-emerald-400',
      active: onlineFilter === 'online',
      onClick: () => onOnlineFilterChange(onlineFilter === 'online' ? '' : 'online'),
    },
    {
      key: 'offline',
      label: t('TeamDirectory.summaryOffline'),
      value: summary.offline,
      valueClass: textPrimary,
      active: onlineFilter === 'offline',
      onClick: () => onOnlineFilterChange(onlineFilter === 'offline' ? '' : 'offline'),
    },
    {
      key: 'reachable',
      label: t('TeamDirectory.summaryReachable'),
      value: summary.reachable_now,
      valueClass: 'text-sky-600 dark:text-sky-400',
      active: reachableOnly,
      onClick: () => onReachableOnlyChange(!reachableOnly),
    },
  ] as const;

  return (
    <section className='mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
      {cards.map((item) => (
        <button
          key={item.key}
          type='button'
          onClick={item.onClick}
          className={`${cardClickable} p-4 text-left ${
            item.active
              ? 'border-blue-300 bg-blue-50 ring-1 ring-blue-200/60 dark:border-blue-400/55 dark:bg-blue-500/20 dark:ring-blue-400/25'
              : ''
          }`}
        >
          <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>{item.label}</p>
          <p className={`mt-1 text-2xl font-bold ${item.valueClass}`}>{item.value}</p>
          <p className={`mt-2 text-[11px] ${muted}`}>{t('TeamDirectory.summaryCardHint')}</p>
        </button>
      ))}
    </section>
  );
}
