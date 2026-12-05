import { useTranslation } from 'react-i18next';

import { USER_PRESENCE_META, type UserPresenceStatus } from '@/types/presence';
import { presenceOptions } from '@/components/users/UserPresenceBadge';

interface TeamDirectoryPresenceChipsProps {
  byPresence: Record<string, number>;
  activePresence: UserPresenceStatus | '';
  onPresenceChange: (value: UserPresenceStatus | '') => void;
}

export default function TeamDirectoryPresenceChips({
  byPresence,
  activePresence,
  onPresenceChange,
}: TeamDirectoryPresenceChipsProps) {
  const { t } = useTranslation();

  const chips = presenceOptions()
    .map((status) => ({
      status,
      count: byPresence[status] ?? 0,
    }))
    .filter((item) => item.count > 0);

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className='space-y-2'>
      <p className='text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-muted)]'>
        {t('TeamDirectory.presenceBreakdown')}
      </p>
      <div className='flex flex-wrap gap-2'>
        {chips.map(({ status, count }) => {
          const meta = USER_PRESENCE_META[status];
          const active = activePresence === status;

          return (
            <button
              key={status}
              type='button'
              onClick={() => onPresenceChange(active ? '' : status)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/20 dark:text-blue-200'
                  : meta.badgeClass
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
              <span>{t(meta.labelKey)}</span>
              <span className='rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] dark:bg-white/10'>
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
