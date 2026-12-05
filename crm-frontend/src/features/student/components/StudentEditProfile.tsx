import { Loader2, Lock, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import SettingsAvatarUpload from '@/features/admin/components/settings/SettingsAvatarUpload';
import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError';
import { SETTINGS_PASSWORD_FIELDS } from '@/features/admin/config/settingsPageConfig';
import { useStudentProfileSettings } from '@/features/student/hooks/useStudentProfileSettings';
import PasswordInput from '@/components/ui/PasswordInput';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import {
  btnPrimary,
  btnSecondary,
  input,
  label,
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  textPrimary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface StudentEditProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export default function StudentEditProfileModal({ open, onClose }: StudentEditProfileModalProps) {
  const { t } = useTranslation();
  const settings = useStudentProfileSettings();

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !settings.user) {
    return null;
  }

  const { user, profile, avatar, avatarInputRef, password } = settings;

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        onClick={onClose}
        aria-label={t('Student.editProfileModal.close')}
      />
      <div
        className={`${modalPanel} max-h-[90vh] max-w-2xl overflow-hidden`}
        role='dialog'
        aria-modal='true'
        aria-labelledby='student-edit-profile-modal-title'
      >
        <div className={`${modalHeader} items-start`}>
          <div>
            <h2
              id='student-edit-profile-modal-title'
              className={`text-lg font-bold ${textPrimary}`}
            >
              {t('Student.editProfileModal.title')}
            </h2>
            <p className={`mt-1 text-sm ${muted}`}>{t('Student.editProfileModal.subtitle')}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className={`rounded-lg p-2 ${muted} transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
            aria-label={t('Student.editProfileModal.close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className='max-h-[calc(90vh-5rem)] overflow-y-auto px-6 pb-6'>
          <SettingsAvatarUpload user={user} avatar={avatar} avatarInputRef={avatarInputRef} />

          <form onSubmit={profile.handleSubmit(profile.onSubmit)} className='mt-6 space-y-5'>
            {profile.success ? (
              <p className='text-sm font-medium text-emerald-600 dark:text-emerald-400'>
                {profile.success}
              </p>
            ) : null}
            {profile.apiError ? (
              <p className='text-sm font-medium text-red-600 dark:text-red-400'>
                {profile.apiError}
              </p>
            ) : null}

            <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
              <div>
                <label className={label} htmlFor='student-profile-email'>
                  {t('Settings.emailLabel')}
                </label>
                <input
                  id='student-profile-email'
                  type='email'
                  autoComplete='email'
                  {...profile.register('email')}
                  className={input}
                  placeholder={t('Settings.emailPlaceholder')}
                />
                <SettingsFormFieldError message={profile.errors.email?.message} />
              </div>

              <div>
                <label className={label} htmlFor='student-profile-phone'>
                  {t('Settings.phoneLabel')}
                </label>
                <input
                  id='student-profile-phone'
                  type='tel'
                  autoComplete='tel'
                  {...profile.register('phone')}
                  className={input}
                  placeholder={t('Settings.phonePlaceholder')}
                />
                <SettingsFormFieldError message={profile.errors.phone?.message} />
              </div>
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

          <section className='mt-8 border-t border-[var(--color-border-subtle)] pt-6'>
            <div className='mb-5 flex items-center gap-4'>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-blue-600 dark:border-[var(--color-border)] dark:bg-[var(--color-surface-muted)] dark:text-blue-400'>
                <Lock size={20} />
              </div>
              <div>
                <h3 className={`text-base font-semibold ${textPrimary}`}>
                  {t('Student.security.title')}
                </h3>
                <p className={`text-sm ${muted}`}>{t('Student.security.subtitle')}</p>
              </div>
            </div>

            <form onSubmit={password.handleSubmit(password.onSubmit)} className='space-y-4'>
              {password.success ? (
                <p className='text-sm font-medium text-emerald-600 dark:text-emerald-400'>
                  {password.success}
                </p>
              ) : null}
              {password.apiError ? (
                <p className='text-sm font-medium text-red-600 dark:text-red-400'>
                  {password.apiError}
                </p>
              ) : null}

              {SETTINGS_PASSWORD_FIELDS.map((field) => {
                const fieldLabel = t(field.labelKey);

                return (
                  <div key={field.name}>
                    <PasswordInput
                      id={`student-modal-${field.id}`}
                      label={fieldLabel}
                      autoComplete={field.autoComplete}
                      placeholder={fieldLabel}
                      {...password.register(field.name)}
                    />
                    <SettingsFormFieldError message={password.errors[field.name]?.message} />
                  </div>
                );
              })}

              <button
                type='submit'
                disabled={password.loading}
                className={`${btnSecondary} w-full sm:w-auto`}
              >
                {password.loading ? <Loader2 size={16} className='animate-spin' /> : null}
                {password.loading ? t('Settings.updating') : t('Settings.updatePassword')}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
