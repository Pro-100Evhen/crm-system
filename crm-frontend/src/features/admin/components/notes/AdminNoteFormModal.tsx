import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import CourseColorPicker from '@/features/admin/components/courses/CourseColorPicker';
import AdminNoteAudienceFields from '@/features/admin/components/notes/AdminNoteAudienceFields';
import Select from '@/components/ui/Select';
import {
  ADMIN_NOTE_TYPES,
  defaultColorForNoteType,
} from '@/features/admin/config/adminNotesConfig';
import type { AdminNote, AdminNoteFormValues, AdminNoteType } from '@/types/adminNotes';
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

interface AdminNoteFormModalProps {
  open: boolean;
  note: AdminNote | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: AdminNoteFormValues) => Promise<void>;
}

function buildInitialValues(note: AdminNote | null): AdminNoteFormValues {
  const type = note?.type ?? 'info';

  return {
    title: note?.title ?? '',
    body: note?.body ?? '',
    type,
    color: note?.color ?? defaultColorForNoteType(type),
    is_pinned: note?.is_pinned ?? false,
    audience_roles: note?.audience_roles ?? [],
    audience_users: note?.audience_users ?? [],
    audience_user_ids:
      note?.audience_user_ids ?? note?.audience_users?.map((user) => user.id) ?? [],
  };
}

export default function AdminNoteFormModal({
  open,
  note,
  submitting,
  onClose,
  onSubmit,
}: AdminNoteFormModalProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<AdminNoteFormValues>(() => buildInitialValues(note));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(buildInitialValues(note));
      setError(null);
    }
  }, [open, note]);

  if (!open) {
    return null;
  }

  const typeOptions = ADMIN_NOTE_TYPES.map((type) => ({
    value: type,
    label: t(`AdminNotes.types.${type}`),
  }));

  const handleTypeChange = (nextType: AdminNoteType) => {
    setValues((current) => ({
      ...current,
      type: nextType,
      color: defaultColorForNoteType(nextType),
    }));
  };

  const handleSubmit = async () => {
    if (!values.body.trim()) {
      setError(t('AdminNotes.form.bodyRequired'));
      return;
    }

    setError(null);
    await onSubmit(values);
  };

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.cancel')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} flex max-h-[90vh] w-full max-w-2xl flex-col`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
        aria-labelledby='admin-note-form-title'
      >
        <div className={modalHeader}>
          <h2 id='admin-note-form-title' className={`text-lg font-bold ${textPrimary}`}>
            {note ? t('AdminNotes.form.editTitle') : t('AdminNotes.form.createTitle')}
          </h2>
          <button type='button' onClick={onClose} className={`${btnSecondary} h-9 px-2`}>
            <X size={16} />
          </button>
        </div>

        <div className='flex-1 space-y-4 overflow-y-auto px-5 py-4'>
          <div>
            <label className={label}>{t('AdminNotes.form.title')}</label>
            <input
              className={input}
              value={values.title}
              onChange={(event) =>
                setValues((current) => ({ ...current, title: event.target.value }))
              }
              placeholder={t('AdminNotes.form.titlePlaceholder')}
            />
          </div>

          <div>
            <label className={label}>{t('AdminNotes.form.body')}</label>
            <textarea
              className={`${input} min-h-32 resize-y`}
              value={values.body}
              onChange={(event) =>
                setValues((current) => ({ ...current, body: event.target.value }))
              }
              placeholder={t('AdminNotes.form.bodyPlaceholder')}
            />
          </div>

          <Select
            label={t('AdminNotes.form.type')}
            value={values.type}
            onChange={(value) => handleTypeChange((value || 'info') as AdminNoteType)}
            options={typeOptions}
            clearable={false}
          />

          <div>
            <p className={`mb-2 text-sm font-medium ${textPrimary}`}>
              {t('AdminNotes.form.color')}
            </p>
            <CourseColorPicker
              value={values.color}
              onChange={(color) => setValues((current) => ({ ...current, color }))}
              disabled={submitting}
            />
          </div>

          <label className='flex items-center gap-2 text-sm text-[var(--color-text-secondary)]'>
            <input
              type='checkbox'
              checked={values.is_pinned}
              onChange={(event) =>
                setValues((current) => ({ ...current, is_pinned: event.target.checked }))
              }
            />
            {t('AdminNotes.form.pin')}
          </label>

          <AdminNoteAudienceFields
            audienceRoles={values.audience_roles}
            audienceUsers={values.audience_users}
            disabled={submitting}
            onRolesChange={(audience_roles) =>
              setValues((current) => ({ ...current, audience_roles }))
            }
            onUsersChange={(audience_users) =>
              setValues((current) => ({
                ...current,
                audience_users,
                audience_user_ids: audience_users.map((user) => user.id),
              }))
            }
          />

          {error ? <p className='text-sm text-red-600'>{error}</p> : null}
        </div>

        <div className={modalFooter}>
          <button type='button' onClick={onClose} className={btnSecondary} disabled={submitting}>
            {t('common.cancel')}
          </button>
          <button
            type='button'
            onClick={() => void handleSubmit()}
            className={btnPrimary}
            disabled={submitting}
          >
            {submitting ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('common.save')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
