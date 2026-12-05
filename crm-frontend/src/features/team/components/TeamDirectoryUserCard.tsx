import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { enUS, uk } from 'date-fns/locale';
import {
  CalendarDays,
  Clock,
  GraduationCap,
  Info,
  Mail,
  MessageCircle,
  Phone,
  Users,
} from 'lucide-react';
import UserAvatar from '@/components/users/UserAvatar';
import { UserPresenceWithNote } from '@/components/users/UserPresenceBadge';
import UserOnlineBadge from '@/features/team/components/UserOnlineBadge';
import {
  TEAM_DIRECTORY_ROLE_LABEL_KEYS,
  type TeamDirectoryRole,
  type TeamDirectoryUser,
} from '@/types/teamDirectory';
import { btnSecondary, card, muted, textPrimary } from '@/styles/theme';

interface TeamDirectoryUserCardProps {
  user: TeamDirectoryUser;
  currentUserId?: number;
  schedulePath?: string;
  onShowDetails: (user: TeamDirectoryUser) => void;
  onMessage: (user: TeamDirectoryUser) => void;
  onOpenSchedule?: (user: TeamDirectoryUser) => void;
}

const roleBadgeClass: Record<TeamDirectoryRole, string> = {
  admin:
    'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-300',
  teacher:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  manager:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
};

export default function TeamDirectoryUserCard({
  user,
  currentUserId,
  schedulePath,
  onShowDetails,
  onMessage,
  onOpenSchedule,
}: TeamDirectoryUserCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('uk') ? uk : enUS;
  const isTeacher = user.roles.includes('teacher');
  const isSelf = currentUserId === user.id;
  const canOpenSchedule = isTeacher && Boolean(schedulePath && onOpenSchedule);

  const profileUpdatedLabel =
    user.profile_updated_at != null
      ? formatDistanceToNow(new Date(user.profile_updated_at), { addSuffix: true, locale })
      : null;

  return (
    <article className={`${card} flex h-full flex-col gap-4 p-5`}>
      <button
        type='button'
        onClick={() => onShowDetails(user)}
        className='flex items-start gap-4 text-left transition-opacity hover:opacity-90'
      >
        <UserAvatar
          name={user.name}
          avatarUrl={user.avatar_url}
          size='lg'
          presenceStatus={user.presence_status}
          showPresence
        />
        <div className='min-w-0 flex-1'>
          <p className={`truncate font-semibold ${textPrimary}`}>{user.name}</p>
          <p className={`truncate text-sm ${muted}`}>{user.email}</p>

          <div className='mt-2'>
            <UserOnlineBadge isOnline={user.is_online} lastSeenAt={user.last_seen_at} />
          </div>

          {user.presence_status ? (
            <div className='mt-2'>
              <UserPresenceWithNote
                status={user.presence_status}
                note={user.presence_note}
                compact
              />
            </div>
          ) : null}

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
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${roleBadgeClass[typedRole]}`}
                >
                  {t(labelKey)}
                </span>
              );
            })}
          </div>
        </div>
      </button>

      <ul className={`space-y-2 text-sm ${muted}`}>
        {user.phone ? (
          <li className='flex items-center gap-2'>
            <Phone size={14} className='shrink-0 text-blue-500' />
            <a
              href={`tel:${user.phone}`}
              className='truncate hover:text-blue-600 dark:hover:text-blue-400'
            >
              {user.phone}
            </a>
          </li>
        ) : null}

        {isTeacher && user.specialization ? (
          <li className='flex items-start gap-2'>
            <GraduationCap size={14} className='mt-0.5 shrink-0 text-emerald-500' />
            <span>{user.specialization}</span>
          </li>
        ) : null}

        {isTeacher && user.weekly_load > 0 ? (
          <li className='flex items-center gap-2'>
            <Clock size={14} className='shrink-0 text-emerald-500' />
            <span>{t('TeamDirectory.weeklyLoad', { hours: user.weekly_load })}</span>
          </li>
        ) : null}

        {isTeacher && user.active_groups_count > 0 ? (
          <li className='flex items-center gap-2'>
            <Users size={14} className='shrink-0 text-emerald-500' />
            <span>{t('TeamDirectory.activeGroups', { count: user.active_groups_count })}</span>
          </li>
        ) : null}

        {profileUpdatedLabel ? (
          <li className='flex items-center gap-2 text-xs'>
            <Clock size={13} className='shrink-0 opacity-70' />
            <span>{t('TeamDirectory.profileUpdated', { when: profileUpdatedLabel })}</span>
          </li>
        ) : null}
      </ul>

      <div className='mt-auto flex flex-wrap gap-2 border-t border-[var(--color-border-subtle)] pt-4'>
        {!isSelf ? (
          <button
            type='button'
            onClick={() => onMessage(user)}
            className={`${btnSecondary} flex-1 px-3 py-2 text-xs`}
          >
            <MessageCircle size={14} />
            {t('TeamDirectory.actionMessage')}
          </button>
        ) : null}
        <a href={`mailto:${user.email}`} className={`${btnSecondary} flex-1 px-3 py-2 text-xs`}>
          <Mail size={14} />
          {t('TeamDirectory.actionEmail')}
        </a>
        {canOpenSchedule ? (
          <button
            type='button'
            onClick={() => onOpenSchedule?.(user)}
            className={`${btnSecondary} flex-1 px-3 py-2 text-xs`}
          >
            <CalendarDays size={14} />
            {t('TeamDirectory.actionSchedule')}
          </button>
        ) : null}
        <button
          type='button'
          onClick={() => onShowDetails(user)}
          className={`${btnSecondary} px-3 py-2 text-xs`}
        >
          <Info size={14} />
          {t('TeamDirectory.actionDetails')}
        </button>
      </div>
    </article>
  );
}
