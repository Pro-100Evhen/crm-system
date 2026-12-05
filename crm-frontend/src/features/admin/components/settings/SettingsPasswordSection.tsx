import { Loader2, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError';
import { SETTINGS_PASSWORD_FIELDS } from '@/features/admin/config/settingsPageConfig';
import type { useProfileSettings } from '@/features/admin/hooks/useProfileSettings';
import PasswordInput from '@/components/ui/PasswordInput';
import { btnPrimary, card, textPrimary, textSecondary } from '@/styles/theme';

type PasswordSectionProps = Pick<ReturnType<typeof useProfileSettings>, 'password'>;

export default function SettingsPasswordSection({ password }: PasswordSectionProps) {
  const { t } = useTranslation();

  return (
    <section className={`${card} p-6 sm:p-8`}>
      <div className='mb-6 flex items-center gap-4'>
        <div className='flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-blue-600 dark:text-blue-400'>
          <Lock size={22} />
        </div>
        <div>
          <h2 className={`text-xl font-semibold ${textPrimary}`}>{t('Settings.securityTitle')}</h2>
          <p className={`text-sm ${textSecondary}`}>{t('Settings.securitySubtitle')}</p>
        </div>
      </div>

      <form onSubmit={password.handleSubmit(password.onSubmit)} className='space-y-5'>
        {password.success ? (
          <p className='text-sm font-medium text-emerald-600 dark:text-emerald-400'>
            {password.success}
          </p>
        ) : null}
        {password.apiError ? (
          <p className='text-sm font-medium text-red-600 dark:text-red-400'>{password.apiError}</p>
        ) : null}

        {SETTINGS_PASSWORD_FIELDS.map((field) => {
          const fieldLabel = t(field.labelKey);
          const error = password.errors[field.name];

          return (
            <div key={field.name}>
              <PasswordInput
                id={field.id}
                label={fieldLabel}
                autoComplete={field.autoComplete}
                placeholder={fieldLabel}
                {...password.register(field.name)}
              />
              <SettingsFormFieldError message={error?.message} />
            </div>
          );
        })}

        <div className='border-t border-[var(--color-border-subtle)] pt-5'>
          <button type='submit' disabled={password.loading} className={`${btnPrimary} w-full`}>
            {password.loading ? <Loader2 size={16} className='animate-spin' /> : null}
            {password.loading ? t('Settings.updating') : t('Settings.updatePassword')}
          </button>
        </div>
      </form>
    </section>
  );
}
