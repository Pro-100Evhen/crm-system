import { Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import type {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import SettingsFormFieldError from '@/features/admin/components/settings/SettingsFormFieldError';
import type { ManagedUser } from '@/features/admin/hooks/useUserManagement';
import type { EditStaffUserValues } from '@/features/admin/schemas/profileSchemas';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { btnPrimary, btnSecondary, input, modalPanel, muted, textPrimary } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface EditStaffUserModalProps {
  open: boolean;
  user: ManagedUser | null;
  onClose: () => void;
  register: UseFormRegister<EditStaffUserValues>;
  watch: UseFormWatch<EditStaffUserValues>;
  setValue: UseFormSetValue<EditStaffUserValues>;
  handleSubmit: UseFormHandleSubmit<EditStaffUserValues>;
  errors: FieldErrors<EditStaffUserValues>;
  loading: boolean;
  apiError: string | null;
  onSubmit: (data: EditStaffUserValues) => Promise<void>;
}

export default function EditStaffUserModal({
  open,
  user,
  onClose,
  register,
  watch,
  setValue,
  handleSubmit,
  errors,
  loading,
  apiError,
  onSubmit,
}: EditStaffUserModalProps) {
  useModalBodyScrollbarCompensation(open);
  const { t } = useTranslation();

  const statusOptions = useMemo(
    () => [
      { value: 'active' as const, label: t('Settings.statusActive') },
      { value: 'inactive' as const, label: t('Settings.statusInactive') },
    ],
    [t],
  );

  const status = watch('status');

  if (!open || !user) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[120] flex items-center justify-center p-4'>
      <button
        type='button'
        className='absolute inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[2px]'
        aria-label={t('Settings.cancel')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} relative z-10 w-full max-w-md`}
        role='dialog'
        aria-modal='true'
        aria-labelledby='edit-staff-user-title'
      >
        <div className='border-b border-slate-100 px-6 py-5 dark:border-[var(--color-border)]'>
          <h2 id='edit-staff-user-title' className={`text-lg font-semibold ${textPrimary}`}>
            {t('Settings.editUserTitle')}
          </h2>
          <p className={`mt-1 text-sm ${muted}`}>{user.name}</p>
        </div>

        <form className='space-y-3 px-6 py-5' onSubmit={handleSubmit(onSubmit)}>
          {apiError ? <p className='text-sm font-medium text-red-600'>{apiError}</p> : null}

          <div>
            <input {...register('name')} placeholder={t('Settings.nameLabel')} className={input} />
            <SettingsFormFieldError message={errors.name?.message} />
          </div>

          <div>
            <input
              {...register('email')}
              type='email'
              placeholder={t('Settings.emailLabel')}
              className={input}
            />
            <SettingsFormFieldError message={errors.email?.message} />
          </div>

          <div>
            <Select<'active' | 'inactive'>
              id='edit-staff-user-status'
              label={t('Settings.statusLabel')}
              value={status ?? ''}
              onChange={(value) =>
                setValue('status', value as 'active' | 'inactive', { shouldValidate: true })
              }
              options={statusOptions}
              clearable={false}
              portaled
            />
            <SettingsFormFieldError message={errors.status?.message} />
          </div>

          {user.role === 'teacher' ? (
            <>
              <div>
                <input
                  {...register('specialization')}
                  placeholder={t('Settings.specializationPlaceholder')}
                  className={input}
                />
                <SettingsFormFieldError message={errors.specialization?.message} />
              </div>
              <div>
                <input
                  {...register('weekly_load', { valueAsNumber: true })}
                  type='number'
                  min={0}
                  max={168}
                  placeholder={t('Settings.weeklyLoadPlaceholder')}
                  className={input}
                />
                <SettingsFormFieldError message={errors.weekly_load?.message} />
              </div>
            </>
          ) : null}

          <div className='flex gap-3 pt-2'>
            <button type='button' onClick={onClose} className={`flex-1 ${btnSecondary}`}>
              {t('Settings.cancel')}
            </button>
            <button type='submit' disabled={loading} className={`flex-1 ${btnPrimary}`}>
              {loading ? <Loader2 size={16} className='animate-spin' /> : null}
              {loading ? t('Settings.saving') : t('Settings.saveProfile')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    getModalRoot(),
  );
}
