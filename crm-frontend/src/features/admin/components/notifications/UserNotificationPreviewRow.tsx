import { useTranslation } from 'react-i18next';

import {
  NotificationTypeIcon,
  notificationAccent,
  notificationSubtitle,
} from '@/features/admin/lib/userNotificationDisplay';
import type { UserNotification } from '@/types/userNotifications';
import { motionRow } from '@/styles/motion';

interface UserNotificationPreviewRowProps {
  item: UserNotification;
  onClick?: (item: UserNotification) => void;
  compact?: boolean;
}

export default function UserNotificationPreviewRow({
  item,
  onClick,
  compact = false,
}: UserNotificationPreviewRowProps) {
  const { t } = useTranslation();
  const accentColor = notificationAccent(item.type, item.meta);
  const subtitle = notificationSubtitle(item, t);
  const iconSize = compact ? 13 : 15;

  const content = (
    <>
      <div
        className={`flex shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] ${
          compact ? 'mt-0.5 h-7 w-7' : 'mt-0.5 h-8 w-8'
        }`}
        style={{ color: accentColor }}
      >
        <NotificationTypeIcon type={item.type} size={iconSize} />
      </div>
      <div className='min-w-0 flex-1'>
        <p className='truncate text-sm font-medium text-[var(--color-text-primary)]'>
          {item.title}
        </p>
        {subtitle ? (
          <p
            className={`line-clamp-2 text-xs text-[var(--color-text-muted)] ${compact ? 'mt-0.5' : 'mt-1'}`}
          >
            {subtitle}
          </p>
        ) : null}
        <p className='mt-0.5 text-[11px] text-[var(--color-text-muted)]'>
          {item.created_at?.slice(0, 16).replace('T', ' ') ?? '—'}
        </p>
      </div>
    </>
  );

  const className = `${motionRow} flex w-full items-start gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3 text-left hover:border-[var(--color-border)] ${
    !item.read ? 'border-l-[3px] bg-blue-50/50 dark:bg-blue-500/5' : ''
  }`;

  if (onClick) {
    return (
      <button
        type='button'
        onClick={() => onClick(item)}
        className={className}
        style={!item.read ? { borderLeftColor: accentColor } : undefined}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={className} style={!item.read ? { borderLeftColor: accentColor } : undefined}>
      {content}
    </div>
  );
}
