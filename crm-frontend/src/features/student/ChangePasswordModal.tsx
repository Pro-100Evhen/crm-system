import { Loader2, Lock } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import PasswordInput from '@/components/ui/PasswordInput';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { useLogout } from '@/hooks/useLogout';
import { btnPrimary, btnSecondary, modalPanel, muted, textPrimary } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';
import { useStudentsPasswordModal } from '@/hooks/queries/useStudentsPasswordModal.ts';
import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError.tsx';

interface ChangePasswordModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  forced?: boolean;
}

export default function ChangePasswordModal({ open, forced = false }: ChangePasswordModalProps) {
  useModalBodyScrollbarCompensation(open);
  const { t } = useTranslation();
  const handleLogout = useLogout('StudentPasswordReset');
  const { password } = useStudentsPasswordModal();

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <div
        className='absolute inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[2px]'
        aria-hidden='true'
      />
      <div
        className={`${modalPanel} max-w-md`}
        role='dialog'
        aria-modal='true'
        aria-labelledby='change-password-modal-title'
      >
        <div className='px-6 pb-2 pt-6'>
          <div className='mb-6 flex items-center gap-4'>
            <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-blue-600 dark:border-[var(--color-border)] dark:bg-[var(--color-surface-muted)] dark:text-blue-400'>
              <Lock size={22} />
            </div>
            <div>
              <h2 id='change-password-modal-title' className={`text-lg font-bold ${textPrimary}`}>
                {t('Student.changePasswordModal.title')}
              </h2>
              <p className={`mt-1 text-sm ${muted}`}>{t('Student.changePasswordModal.subtitle')}</p>
            </div>
          </div>

          <form className='space-y-4' onSubmit={password.handleSubmit(password.onSubmit)}>
            {password.success ? (
              <p className='text-sm font-medium text-emerald-600'>{password.success}</p>
            ) : null}
            {password.apiError ? (
              <p className='text-sm font-medium text-red-600'>{password.apiError}</p>
            ) : null}
            <PasswordInput
              {...password.register('password')}
              id='student-new-password'
              name='password'
              label={t('Student.changePasswordModal.password')}
              autoComplete='new-password'
              placeholder={t('Student.changePasswordModal.password')}
            />
            <SettingsFormFieldError message={password.errors['password']?.message} />
            <PasswordInput
              {...password.register('password_confirmation')}
              id='student-confirm-password'
              name='password_confirmation'
              label={t('Student.changePasswordModal.confirmPassword')}
              autoComplete='new-password'
              placeholder={t('Student.changePasswordModal.confirmPassword')}
            />
            <SettingsFormFieldError message={password.errors['password_confirmation']?.message} />
            <button type='submit' disabled={password.loading} className={`${btnPrimary} w-full`}>
              {password.loading ? <Loader2 size={16} className='animate-spin' /> : null}
              {password.loading ? t('Settings.updating') : t('Settings.updatePassword')}
            </button>
            {forced ? (
              <button
                type='button'
                onClick={() => void handleLogout()}
                disabled={password.loading}
                className={`${btnSecondary} w-full`}
              >
                {t('Student.changePasswordModal.logout')}
              </button>
            ) : null}
          </form>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
