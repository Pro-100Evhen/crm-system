import { useTranslation } from 'react-i18next';

import {
  normalizePresenceStatus,
  USER_PRESENCE_META,
  type UserPresenceStatus,
} from '@/types/presence';

interface UserPresenceBadgeProps {
  status?: string | null;
  note?: string | null;
  compact?: boolean;
  className?: string;
}

export default function UserPresenceBadge({
  status,
  note,
  compact = false,
  className = '',
}: UserPresenceBadgeProps) {
  const { t } = useTranslation();
  const resolved = normalizePresenceStatus(status);
  const meta = USER_PRESENCE_META[resolved];

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs ${className}`}
        title={note ? `${t(meta.labelKey)} · ${note}` : t(meta.labelKey)}
      >
        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden />
        <span>{t(meta.labelKey)}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass} ${className}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden />
      <span className='truncate'>{t(meta.labelKey)}</span>
      {note ? <span className='truncate font-normal opacity-80'>· {note}</span> : null}
    </span>
  );
}

export function UserPresenceDot({
  status,
  className = '',
}: {
  status?: string | null;
  className?: string;
}) {
  const resolved = normalizePresenceStatus(status);
  const meta = USER_PRESENCE_META[resolved];

  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ring-2 ring-[var(--color-surface)] ${meta.dotClass} ${className}`}
      aria-hidden
    />
  );
}

export function presenceOptions(): UserPresenceStatus[] {
  return Object.keys(USER_PRESENCE_META) as UserPresenceStatus[];
}

interface UserPresenceWithNoteProps {
  status?: string | null;
  note?: string | null;
  compact?: boolean;
  className?: string;
}

/** Статус + примітка окремим рядком (для карток користувачів). */
export function UserPresenceWithNote({
  status,
  note,
  compact = false,
  className = '',
}: UserPresenceWithNoteProps) {
  const trimmedNote = note?.trim() ?? '';

  return (
    <div className={`space-y-1 ${className}`}>
      <UserPresenceBadge status={status} compact={compact} />
      {trimmedNote ? (
        <p className='text-xs leading-relaxed text-[var(--color-text-muted)] break-words'>
          {trimmedNote}
        </p>
      ) : null}
    </div>
  );
}
