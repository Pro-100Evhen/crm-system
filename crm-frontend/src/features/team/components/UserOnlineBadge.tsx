import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { enUS, uk } from 'date-fns/locale';

interface UserOnlineBadgeProps {
  isOnline: boolean;
  lastSeenAt?: string | null;
  className?: string;
}

export default function UserOnlineBadge({
  isOnline,
  lastSeenAt,
  className = '',
}: UserOnlineBadgeProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('uk') ? uk : enUS;

  const lastSeenLabel =
    !isOnline && lastSeenAt
      ? formatDistanceToNow(new Date(lastSeenAt), { addSuffix: true, locale })
      : null;

  return (
    <div className={`space-y-0.5 ${className}`}>
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
          isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400 dark:bg-slate-600'
          }`}
          aria-hidden
        />
        {isOnline ? t('TeamDirectory.onlineNow') : t('TeamDirectory.offlineNow')}
      </span>
      {lastSeenLabel ? (
        <p className='text-[11px] text-[var(--color-text-muted)]'>
          {t('TeamDirectory.lastSeen', { when: lastSeenLabel })}
        </p>
      ) : null}
    </div>
  );
}
