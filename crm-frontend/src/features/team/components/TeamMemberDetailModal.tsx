import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { enUS, uk } from 'date-fns/locale';
import {
  CalendarDays,
  Copy,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Users,
  X,
} from 'lucide-react';

import UserAvatar from '@/components/users/UserAvatar';
import { UserPresenceWithNote } from '@/components/users/UserPresenceBadge';
import UserOnlineBadge from '@/features/team/components/UserOnlineBadge';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import {
  TEAM_DIRECTORY_ROLE_LABEL_KEYS,
  type TeamDirectoryRole,
  type TeamDirectoryUser,
} from '@/types/teamDirectory';
import { copyTeamContact } from '@/features/team/lib/teamDirectoryUtils';
import {
  btnPrimary,
  btnSecondary,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  textPrimary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';
import { notify } from '@/utils/notify';

interface TeamMemberDetailModalProps {
  user: TeamDirectoryUser | null;
  currentUserId?: number;
  schedulePath?: string;
  onClose: () => void;
  onMessage: (user: TeamDirectoryUser) => void;
  onOpenSchedule?: (user: TeamDirectoryUser) => void;
}

export default function TeamMemberDetailModal({
  user,
  currentUserId,
  schedulePath,
  onClose,
  onMessage,
  onOpenSchedule,
}: TeamMemberDetailModalProps) {
  const { t, i18n } = useTranslation();
  const [copying, setCopying] = useState<string | null>(null);
  const locale = i18n.language.startsWith('uk') ? uk : enUS;
  const open = user != null;

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!user) {
    return null;
  }

  const isSelf = currentUserId === user.id;
  const isTeacher = user.roles.includes('teacher');
  const canOpenSchedule = isTeacher && Boolean(schedulePath && onOpenSchedule);

  const profileUpdatedLabel =
    user.profile_updated_at != null
      ? formatDistanceToNow(new Date(user.profile_updated_at), { addSuffix: true, locale })
      : null;

  const handleCopy = async (label: string, value: string) => {
    setCopying(label);
    const copied = await copyTeamContact(value);
    setCopying(null);
    if (copied) {
      notify(t('TeamDirectory.copied'), 'success', 2500);
      return;
    }
    notify(t('TeamDirectory.copyFailed'), 'error');
  };

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <div className={modalOverlay} aria-label={t('common.close')} onClick={onClose} />
      <div role='dialog' aria-modal='true' className={`${modalPanel} max-w-lg shadow-xl`}>
        <div className={`${modalHeader} items-start gap-4 px-6 py-5`}>
          <UserAvatar
            name={user.name}
            avatarUrl={user.avatar_url}
            size='lg'
            presenceStatus={user.presence_status}
            showPresence
          />
          <div className='min-w-0 flex-1'>
            <h2 className={`truncate text-lg font-semibold ${textPrimary}`}>{user.name}</h2>
            <p className={`truncate text-sm ${muted}`}>{user.email}</p>
            <div className='mt-2 flex flex-wrap gap-1.5'>
              {user.roles.map((role) => {
                const typedRole = role as TeamDirectoryRole;
                const labelKey = TEAM_DIRECTORY_ROLE_LABEL_KEYS[typedRole];
                if (!labelKey) {
                  return null;
                }
                return (
                  <span
                    key={role}
                    className='rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]'
                  >
                    {t(labelKey)}
                  </span>
                );
              })}
            </div>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)]'
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className='space-y-4 px-6 pb-2'>
          <UserOnlineBadge isOnline={user.is_online} lastSeenAt={user.last_seen_at} />

          {user.presence_status ? (
            <UserPresenceWithNote
              status={user.presence_status}
              note={user.presence_note}
              compact={false}
            />
          ) : null}

          <dl className={`space-y-3 text-sm ${muted}`}>
            <div className='flex items-start justify-between gap-3'>
              <dt className='inline-flex items-center gap-2'>
                <Mail size={14} className='shrink-0 text-blue-500' />
                {t('TeamDirectory.contactEmail')}
              </dt>
              <dd className='flex min-w-0 items-center gap-2 text-right'>
                <a
                  href={`mailto:${user.email}`}
                  className='truncate hover:text-blue-600 dark:hover:text-blue-400'
                >
                  {user.email}
                </a>
                <button
                  type='button'
                  onClick={() => void handleCopy('email', user.email)}
                  className='shrink-0 rounded-md p-1 hover:bg-[var(--color-hover-surface)]'
                  aria-label={t('TeamDirectory.copyEmail')}
                >
                  <Copy size={14} className={copying === 'email' ? 'opacity-50' : undefined} />
                </button>
              </dd>
            </div>

            {user.phone ? (
              <div className='flex items-start justify-between gap-3'>
                <dt className='inline-flex items-center gap-2'>
                  <Phone size={14} className='shrink-0 text-blue-500' />
                  {t('TeamDirectory.contactPhone')}
                </dt>
                <dd className='flex min-w-0 items-center gap-2 text-right'>
                  <a
                    href={`tel:${user.phone}`}
                    className='truncate hover:text-blue-600 dark:hover:text-blue-400'
                  >
                    {user.phone}
                  </a>
                  <button
                    type='button'
                    onClick={() => void handleCopy('phone', user.phone!)}
                    className='shrink-0 rounded-md p-1 hover:bg-[var(--color-hover-surface)]'
                    aria-label={t('TeamDirectory.copyPhone')}
                  >
                    <Copy size={14} className={copying === 'phone' ? 'opacity-50' : undefined} />
                  </button>
                </dd>
              </div>
            ) : null}

            {isTeacher && user.specialization ? (
              <div className='flex items-start gap-2'>
                <GraduationCap size={14} className='mt-0.5 shrink-0 text-emerald-500' />
                <span>{user.specialization}</span>
              </div>
            ) : null}

            {isTeacher && user.weekly_load > 0 ? (
              <div className='flex items-center gap-2'>
                <CalendarDays size={14} className='shrink-0 text-emerald-500' />
                <span>{t('TeamDirectory.weeklyLoad', { hours: user.weekly_load })}</span>
              </div>
            ) : null}

            {isTeacher && user.active_groups_count > 0 ? (
              <div className='flex items-center gap-2'>
                <Users size={14} className='shrink-0 text-emerald-500' />
                <span>{t('TeamDirectory.activeGroups', { count: user.active_groups_count })}</span>
              </div>
            ) : null}

            {profileUpdatedLabel ? (
              <div className='text-xs opacity-80'>
                {t('TeamDirectory.profileUpdated', { when: profileUpdatedLabel })}
              </div>
            ) : null}
          </dl>
        </div>

        <div className={`${modalFooter} flex-wrap gap-2 px-6 pb-6 pt-4`}>
          {!isSelf ? (
            <button
              type='button'
              onClick={() => onMessage(user)}
              className={`${btnPrimary} flex-1 py-2.5 text-sm`}
            >
              <MessageCircle size={16} />
              {t('TeamDirectory.actionMessage')}
            </button>
          ) : null}
          {canOpenSchedule ? (
            <button
              type='button'
              onClick={() => onOpenSchedule?.(user)}
              className={`${btnSecondary} flex-1 py-2.5 text-sm`}
            >
              <CalendarDays size={16} />
              {t('TeamDirectory.actionSchedule')}
            </button>
          ) : null}
          <a href={`mailto:${user.email}`} className={`${btnSecondary} flex-1 py-2.5 text-sm`}>
            <Mail size={16} />
            {t('TeamDirectory.actionEmail')}
          </a>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
