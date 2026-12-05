import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import type { JobVacancyFormPayload } from '@/types/careers';
import {
  btnPrimary,
  btnSecondary,
  input,
  label,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  textPrimary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface VacancyFormModalProps {
  open: boolean;
  editing: boolean;
  form: JobVacancyFormPayload;
  saving: boolean;
  onClose: () => void;
  onChange: (form: JobVacancyFormPayload) => void;
  onSave: () => void;
}

export default function VacancyFormModal({
  open,
  editing,
  form,
  saving,
  onClose,
  onChange,
  onSave,
}: VacancyFormModalProps) {
  const { t } = useTranslation();
  useModalBodyScrollbarCompensation(open);

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('Settings.cancel')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} flex max-h-[90vh] w-full max-w-lg flex-col`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
        aria-labelledby='vacancy-form-title'
      >
        <div className={modalHeader}>
          <h2 id='vacancy-form-title' className={`text-lg font-bold ${textPrimary}`}>
            {editing ? t('Vacancies.editTitle') : t('Vacancies.createTitle')}
          </h2>
          <button type='button' onClick={onClose} className={`${btnSecondary} h-9 px-2`}>
            <X size={16} />
          </button>
        </div>

        <div className='flex-1 space-y-4 overflow-y-auto px-5 py-4'>
          <div>
            <label className={label}>{t('Vacancies.fieldTitle')}</label>
            <input
              className={input}
              value={form.title}
              onChange={(event) => onChange({ ...form, title: event.target.value })}
            />
          </div>
          <div>
            <label className={label}>{t('Vacancies.fieldDescription')}</label>
            <textarea
              className={`${input} min-h-28 resize-y`}
              value={form.description}
              onChange={(event) => onChange({ ...form, description: event.target.value })}
            />
          </div>
          <div>
            <label className={label}>{t('Vacancies.fieldRequirements')}</label>
            <textarea
              className={`${input} min-h-24 resize-y`}
              value={form.requirements ?? ''}
              onChange={(event) => onChange({ ...form, requirements: event.target.value })}
            />
          </div>
          <label className='flex items-center gap-2 text-sm text-[var(--color-text-secondary)]'>
            <input
              type='checkbox'
              checked={form.is_published ?? false}
              onChange={(event) => onChange({ ...form, is_published: event.target.checked })}
            />
            {t('Vacancies.fieldPublished')}
          </label>
        </div>

        <div className={modalFooter}>
          <button type='button' onClick={onClose} className={btnSecondary} disabled={saving}>
            {t('Settings.cancel')}
          </button>
          <button
            type='button'
            onClick={onSave}
            disabled={saving || !form.title.trim() || !form.description.trim()}
            className={btnPrimary}
          >
            {saving ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('Vacancies.save')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
