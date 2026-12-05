import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import SettingsAvatarUpload from '@/features/admin/components/settings/SettingsAvatarUpload';
import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError';
import SettingsPresenceFields from '@/features/admin/components/settings/SettingsPresenceFields';
import {
  SETTINGS_PROFILE_BASE_FIELDS,
  SETTINGS_PROFILE_TEACHER_FIELDS,
} from '@/features/admin/config/settingsPageConfig';
import type { useProfileSettings } from '@/features/admin/hooks/useProfileSettings';
import { userCanSetPresence } from '@/lib/userPresence';
import { btnPrimary, card, input, label, textPrimary, textSecondary } from '@/styles/theme';

type ProfileSectionProps = Pick<
  ReturnType<typeof useProfileSettings>,
  'profile' | 'avatar' | 'avatarInputRef' | 'user' | 'isTeacher'
>;

export default function SettingsProfileSection({
  profile,
  avatar,
  avatarInputRef,
  user,
  isTeacher,
}: ProfileSectionProps) {
  const { t } = useTranslation();

  if (!user) {
    return null;
  }

  const fields = [
    ...SETTINGS_PROFILE_BASE_FIELDS,
    ...(isTeacher ? SETTINGS_PROFILE_TEACHER_FIELDS : []),
  ];

  return (
    <section className={`${card} p-6 sm:p-8`}>
      <div className='mb-6'>
        <h2 className={`text-xl font-semibold ${textPrimary}`}>{t('Settings.profileTitle')}</h2>
        <p className={`mt-1 text-sm ${textSecondary}`}>{t('Settings.profileSubtitle')}</p>
      </div>

      <SettingsAvatarUpload user={user} avatar={avatar} avatarInputRef={avatarInputRef} />

      <form onSubmit={profile.handleSubmit(profile.onSubmit)} className='mt-6 space-y-6'>
        {profile.success ? (
          <p className='text-sm font-medium text-emerald-600 dark:text-emerald-400'>
            {profile.success}
          </p>
        ) : null}
        {profile.apiError ? (
          <p className='text-sm font-medium text-red-600 dark:text-red-400'>{profile.apiError}</p>
        ) : null}

        {userCanSetPresence(user) ? <SettingsPresenceFields profile={profile} /> : null}

        <div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
          {fields.map((field) => {
            const error = profile.errors[field.name];

            return (
              <div key={field.name}>
                <label className={label} htmlFor={`settings-${field.name}`}>
                  {t(field.labelKey)}
                </label>
                <input
                  id={`settings-${field.name}`}
                  type={field.type ?? 'text'}
                  {...profile.register(
                    field.name,
                    field.type === 'number' ? { valueAsNumber: true } : undefined,
                  )}
                  className={input}
                  placeholder={t(field.placeholderKey)}
                />
                <SettingsFormFieldError message={error?.message} />
              </div>
            );
          })}
        </div>

        <div className='flex justify-end border-t border-[var(--color-border-subtle)] pt-5'>
          <button
            type='submit'
            disabled={profile.loading}
            className={`${btnPrimary} min-w-[180px]`}
          >
            {profile.loading ? <Loader2 size={16} className='animate-spin' /> : null}
            {profile.loading ? t('Settings.saving') : t('Settings.saveProfile')}
          </button>
        </div>
      </form>
    </section>
  );
}
