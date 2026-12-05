import { useTranslation } from 'react-i18next';

import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError';
import UserPresenceBadge, { presenceOptions } from '@/components/users/UserPresenceBadge';
import type { useProfileSettings } from '@/features/admin/hooks/useProfileSettings';
import { USER_PRESENCE_META, type UserPresenceStatus } from '@/types/presence';
import { input, label, textSecondary } from '@/styles/theme';

type SettingsPresenceFieldsProps = Pick<ReturnType<typeof useProfileSettings>, 'profile'>;

export default function SettingsPresenceFields({ profile }: SettingsPresenceFieldsProps) {
  const { t } = useTranslation();
  const selected = profile.watch('presence_status');

  return (
    <div className='space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-4'>
      <div>
        <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
          {t('Presence.settingsTitle')}
        </h3>
        <p className={`mt-1 text-xs ${textSecondary}`}>{t('Presence.settingsHint')}</p>
      </div>

      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
        {presenceOptions().map((status) => {
          const meta = USER_PRESENCE_META[status];
          const active = selected === status;

          return (
            <button
              key={status}
              type='button'
              onClick={() => profile.setValue('presence_status', status, { shouldDirty: true })}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active
                  ? 'border-blue-300 bg-blue-50 dark:border-blue-400/40 dark:bg-blue-500/15'
                  : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:border-blue-200'
              }`}
            >
              <span className={`h-3 w-3 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden />
              <span className='text-sm font-medium'>{t(meta.labelKey)}</span>
            </button>
          );
        })}
      </div>

      <div>
        <label className={label} htmlFor='settings-presence-note'>
          {t('Presence.noteLabel')}
        </label>
        <input
          id='settings-presence-note'
          {...profile.register('presence_note')}
          className={input}
          placeholder={t('Presence.notePlaceholder')}
          maxLength={120}
        />
        <SettingsFormFieldError message={profile.errors.presence_note?.message} />
      </div>

      <UserPresenceBadge
        status={selected as UserPresenceStatus}
        note={profile.watch('presence_note')}
      />
    </div>
  );
}
