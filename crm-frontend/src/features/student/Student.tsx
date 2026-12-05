import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ThemeToggle } from '@/components/ThemeToggle';
import UserProfileBadge from '@/components/users/UserProfileBadge';
import { useAuth } from '@/context/AuthContext';
import StudentEditProfileModal from '@/features/student/components/StudentEditProfile';
import { page, btnSecondary } from '@/styles/theme';
import { TranslateBtn } from '@/components/TranslateBtn.tsx';

export default function Student() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const mustResetPassword = Boolean(user?.is_password_reset_required);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  return (
    <div className={page}>
      <div className='mx-auto max-w-6xl px-4 py-8'>
        <header className='mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
          <div className='space-y-3'>
            <Link
              to='/'
              className='inline-block text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
            >
              {t('Teacher.backHome')}
            </Link>
            {user ? <UserProfileBadge user={user} size='lg' /> : null}
          </div>
          <div className='flex items-center gap-2'>
            <TranslateBtn />
            <ThemeToggle />
          </div>
        </header>

        {mustResetPassword ? (
          <p className='mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'>
            {t('Student.security.forcedResetHint')}
          </p>
        ) : (
          <div className='rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-6'>
            <h2 className='text-lg font-semibold text-[var(--color-text-primary)]'>
              {t('Student.pageTitle')}
            </h2>
            <p className='mt-1 text-sm text-[var(--color-text-muted)]'>
              {t('Student.pageSubtitle')}
            </p>
            <button
              type='button'
              onClick={() => setProfileModalOpen(true)}
              className={`${btnSecondary} mt-5`}
            >
              {t('Student.editProfileModal.open')}
            </button>
          </div>
        )}
      </div>

      <StudentEditProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
    </div>
  );
}
