import { Archive, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { btnSecondary, muted } from '@/styles/theme';

interface GroupsPageActionsProps {
  archivedGroupsCount: number;
  isLoading: boolean;
  onOpenArchive: () => void;
  onRefresh: () => void;
}

export default function GroupsPageActions({
  archivedGroupsCount,
  isLoading,
  onOpenArchive,
  onRefresh,
}: GroupsPageActionsProps) {
  const { t } = useTranslation();

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <button
        type='button'
        onClick={onOpenArchive}
        className={`${btnSecondary} text-xs ring-2 ring-[var(--color-border)]`}
      >
        <Archive size={16} />
        {t('TeachersTab.archive.open')}
        {archivedGroupsCount > 0 ? (
          <span
            className={`rounded-full bg-[var(--color-surface-muted)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${muted}`}
          >
            {archivedGroupsCount}
          </span>
        ) : null}
      </button>
      <button type='button' onClick={onRefresh} className={`${btnSecondary} text-xs`}>
        <RefreshCw size={16} className={isLoading ? 'animate-spin' : undefined} />
        {t('GroupsTab.refresh')}
      </button>
    </div>
  );
}
