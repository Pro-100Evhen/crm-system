import { useMemo, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import UserAvatar from '@/components/users/UserAvatar';
import UserPresenceBadge, { presenceOptions } from '@/components/users/UserPresenceBadge';
import { updateProfile } from '@/api/profile';
import { useAuth } from '@/context/AuthContext';
import { userCanSetPresence } from '@/lib/userPresence';
import { notify } from '@/utils/notify';
import { USER_PRESENCE_META, type UserPresenceStatus } from '@/types/presence';
import { btnSecondary, muted, textPrimary } from '@/styles/theme';

interface UserPresenceMenuProps {
  variant?: 'button' | 'profile';
  /** Компактний блок у шапці (ім'я справа від аватара) або розгорнутий (головна / кабінет). */
  profileLayout?: 'compact' | 'expanded';
  showRole?: boolean;
  showEmail?: boolean;
  showRoles?: boolean;
  avatarSize?: 'sm' | 'lg' | 'xl';
  className?: string;
}

export default function UserPresenceMenu({
  variant = 'button',
  profileLayout = 'compact',
  showRole = false,
  showEmail = false,
  showRoles = false,
  avatarSize = 'sm',
  className = '',
}: UserPresenceMenuProps) {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const canUse = userCanSetPresence(user);

  const currentStatus = useMemo(
    () => (user?.presence_status as UserPresenceStatus | undefined) ?? 'available',
    [user?.presence_status],
  );

  if (!user || !canUse) {
    return null;
  }

  const roles = user.roles?.map((role) => role.name) ?? [];
  const statusLabel = t(USER_PRESENCE_META[currentStatus].labelKey);
  const note = user.presence_note?.trim() ?? '';

  const applyStatus = async (status: UserPresenceStatus) => {
    if (loading || status === currentStatus) {
      setOpen(false);
      return;
    }

    setLoading(true);

    try {
      await updateProfile({
        name: user.name,
        email: user.email,
        phone: user.phone ?? null,
        presence_status: status,
        presence_note: user.presence_note ?? null,
        ...(user.roles?.some((role) => role.name === 'teacher')
          ? {
              specialization: user.specialization,
              weekly_load: user.weekly_load,
            }
          : {}),
      });
      await refreshUser();
      notify(t('Presence.updated'), 'success');
      setOpen(false);
    } catch {
      notify(t('Presence.updateFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const dropdown = open ? (
    <>
      <button
        type='button'
        className='fixed inset-0 z-[120] cursor-default'
        aria-label={t('common.cancel')}
        onClick={() => setOpen(false)}
      />
      <div className='absolute right-0 z-[130] mt-2 w-64 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg'>
        <div className='border-b border-[var(--color-border-subtle)] px-3 py-2.5'>
          <p className='text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
            {t('Presence.currentStatus')}
          </p>
          <div className='mt-1.5'>
            <UserPresenceBadge status={currentStatus} note={note || null} />
          </div>
          {note ? (
            <p className={`mt-2 text-xs leading-relaxed ${muted}`}>{note}</p>
          ) : (
            <p className={`mt-2 text-xs italic ${muted}`}>{t('Presence.noNote')}</p>
          )}
        </div>
        <div className='p-1'>
          {presenceOptions().map((status) => {
            const meta = USER_PRESENCE_META[status];
            const active = status === currentStatus;

            return (
              <button
                key={status}
                type='button'
                disabled={loading}
                onClick={() => void applyStatus(status)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'hover:bg-[var(--color-hover-surface)]'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} aria-hidden />
                {t(meta.labelKey)}
              </button>
            );
          })}
        </div>
      </div>
    </>
  ) : null;

  if (variant === 'profile') {
    const isExpanded = profileLayout === 'expanded';
    const resolvedAvatarSize = isExpanded ? (avatarSize === 'sm' ? 'xl' : avatarSize) : avatarSize;

    return (
      <div className={`relative ${className}`}>
        <button
          type='button'
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup='listbox'
          title={note ? `${statusLabel} · ${note}` : statusLabel}
          className={`group flex max-w-full items-center gap-2 rounded-xl border border-transparent px-1.5 py-1 text-left transition-colors hover:border-[var(--color-border-subtle)] hover:bg-[var(--color-hover-surface)] ${
            isExpanded ? 'gap-4 px-2 py-2' : ''
          }`}
        >
          {loading ? <Loader2 size={16} className='shrink-0 animate-spin text-blue-500' /> : null}

          {isExpanded ? (
            <>
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatar_url}
                size={resolvedAvatarSize}
                shape='rounded'
                presenceStatus={user.presence_status}
                showPresence
              />
              <div className='min-w-0 flex-1'>
                <p className={`truncate font-semibold ${textPrimary}`}>{user.name}</p>
                {showEmail ? <p className={`truncate text-sm ${muted}`}>{user.email}</p> : null}
                {showRoles && roles.length > 0 ? (
                  <div className='mt-2 flex flex-wrap gap-2'>
                    {roles.map((role) => (
                      <span
                        key={role}
                        className='rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className='mt-2 space-y-1'>
                  <UserPresenceBadge status={currentStatus} compact />
                  {note ? <p className={`truncate text-xs ${muted}`}>{note}</p> : null}
                </div>
              </div>
            </>
          ) : (
            <>
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatar_url}
                size={resolvedAvatarSize}
                presenceStatus={user.presence_status}
                showPresence
              />
              <div className='hidden min-w-0 max-w-[9.5rem] lg:block'>
                <p className={`truncate text-sm font-semibold leading-tight ${textPrimary}`}>
                  {user.name}
                </p>
                {showRole && roles[0] ? (
                  <p className='mt-0.5 truncate text-[11px] font-medium capitalize text-blue-600 dark:text-blue-300'>
                    {roles[0]}
                  </p>
                ) : (
                  <div className='mt-0.5'>
                    <UserPresenceBadge status={currentStatus} compact className='text-[10px]' />
                  </div>
                )}
              </div>
            </>
          )}

          <ChevronDown
            size={14}
            className={`shrink-0 text-[var(--color-text-muted)] transition-transform group-hover:text-[var(--color-text-primary)] ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {dropdown}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <button
        type='button'
        className={`${btnSecondary} gap-2 px-2.5 py-1.5 text-xs`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        title={note ? `${statusLabel} · ${note}` : statusLabel}
      >
        {loading ? <Loader2 size={14} className='animate-spin' /> : null}
        <UserPresenceBadge status={currentStatus} note={note || null} compact />
        <ChevronDown size={14} className={open ? 'rotate-180' : undefined} />
      </button>
      {dropdown}
    </div>
  );
}
