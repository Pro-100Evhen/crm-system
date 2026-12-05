import { Mail, Phone, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import UserAvatar from '@/components/users/UserAvatar';
import type { User } from '@/types/auth';
import { card } from '@/styles/theme';

import ReadOnlyField from './ReadOnlyField';

interface StudentProfileSectionProps {
  user: User;
  displayName: string;
  displayEmail: string;
  phoneValue: string;
  onEditProfile: () => void;
}

export default function StudentProfileSection({
  user,
  displayName,
  displayEmail,
  phoneValue,
  onEditProfile,
}: StudentProfileSectionProps) {
  const { t } = useTranslation();

  return (
    <section className={`${card} overflow-hidden`}>
      <div className='flex justify-between border-b border-[var(--color-border-subtle)] bg-gradient-to-r from-blue-50/80 via-white to-indigo-50/50 px-5 py-5 dark:from-blue-500/10 dark:via-[var(--color-surface-elevated)] dark:to-indigo-500/10 sm:px-6'>
        <div className='flex flex-col gap-5 sm:flex-row sm:items-center'>
          <UserAvatar
            name={displayName}
            avatarUrl={user.avatar_url}
            size='xl'
            shape='rounded'
            presenceStatus={user.presence_status}
          />
          <div className='min-w-0'>
            <p className='text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300'>
              {t('Home.studentDashboard.profileTitle')}
            </p>
            <h2 className='mt-1 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]'>
              {displayName}
            </h2>
            <p className='mt-1 text-sm text-[var(--color-text-muted)]'>
              {t('Home.studentDashboard.profileHint')}
            </p>
          </div>
        </div>
        <button
          type='button'
          onClick={onEditProfile}
          className='text-sm font-semibold tracking-wide text-blue-700 transition-colors hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200'
        >
          {t('Home.studentDashboard.profileEdit')}
        </button>
      </div>

      <div className='grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3'>
        <ReadOnlyField
          icon={UserIcon}
          label={t('Home.studentDashboard.fullName')}
          value={displayName}
        />
        <ReadOnlyField icon={Mail} label={t('Home.studentDashboard.email')} value={displayEmail} />
        <ReadOnlyField icon={Phone} label={t('Home.studentDashboard.phone')} value={phoneValue} />
      </div>
    </section>
  );
}
