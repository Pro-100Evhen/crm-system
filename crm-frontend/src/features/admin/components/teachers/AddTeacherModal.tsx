import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { UseFormReturn } from 'react-hook-form';

import type { CreateTeacherValues } from '@/features/admin/schemas/teacherSchemas';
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

interface AddTeacherModalProps {
  open: boolean;
  loading: boolean;
  form: UseFormReturn<CreateTeacherValues>;
  onClose: () => void;
  onSubmit: () => void;
}

export default function AddTeacherModal({
  open,
  loading,
  form,
  onClose,
  onSubmit,
}: AddTeacherModalProps) {
  const { t } = useTranslation();
  const {
    register,
    formState: { errors },
  } = form;

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('TeachersTab.modal.close')}
        onClick={onClose}
      />
      <div className={`${modalPanel} max-w-lg`} role='dialog' aria-modal='true'>
        <div className={`${modalHeader} items-start`}>
          <div>
            <h3 className={`text-lg font-bold ${textPrimary}`}>{t('TeachersTab.modal.title')}</h3>
            <p className={`mt-1 text-sm ${muted}`}>{t('TeachersTab.modal.subtitle')}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className={`rounded-lg p-2 ${muted} transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
            aria-label={t('TeachersTab.modal.close')}
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className='space-y-4 px-5 py-5'
        >
          <div>
            <label htmlFor='teacher-name' className={label}>
              {t('TeachersTab.modal.name')}
            </label>
            <input id='teacher-name' {...register('name')} className={input} autoFocus />
            {errors.name ? (
              <p className='mt-1 text-xs text-red-600'>{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor='teacher-email' className={label}>
              {t('TeachersTab.modal.email')}
            </label>
            <input id='teacher-email' type='email' {...register('email')} className={input} />
            {errors.email ? (
              <p className='mt-1 text-xs text-red-600'>{errors.email.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor='teacher-password' className={label}>
              {t('TeachersTab.modal.password')}
            </label>
            <input
              id='teacher-password'
              type='password'
              {...register('password')}
              className={input}
            />
            {errors.password ? (
              <p className='mt-1 text-xs text-red-600'>{errors.password.message}</p>
            ) : null}
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div>
              <label htmlFor='teacher-specialization' className={label}>
                {t('TeachersTab.modal.specialization')}
              </label>
              <input
                id='teacher-specialization'
                {...register('specialization')}
                placeholder={t('TeachersTab.modal.specializationPlaceholder')}
                className={input}
              />
            </div>
            <div>
              <label htmlFor='teacher-load' className={label}>
                {t('TeachersTab.modal.weeklyLoad')}
              </label>
              <input
                id='teacher-load'
                type='number'
                min={0}
                max={60}
                {...register('weekly_load', { valueAsNumber: true })}
                className={input}
              />
              {errors.weekly_load ? (
                <p className='mt-1 text-xs text-red-600'>{errors.weekly_load.message}</p>
              ) : null}
            </div>
          </div>

          <div className='flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4'>
            <button type='button' onClick={onClose} className={btnSecondary}>
              {t('TeachersTab.modal.cancel')}
            </button>
            <button type='submit' disabled={loading} className={btnPrimary}>
              {loading ? <Loader2 size={16} className='animate-spin' /> : null}
              {loading ? t('TeachersTab.modal.creating') : t('TeachersTab.modal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    getModalRoot(),
  );
}
