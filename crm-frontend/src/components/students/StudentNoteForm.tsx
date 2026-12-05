import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import StudentNoteAudienceFields from '@/components/students/StudentNoteAudienceFields';
import Select from '@/components/ui/Select';
import CourseColorPicker from '@/features/admin/components/courses/CourseColorPicker';
import {
  defaultColorForStudentNoteType,
  STUDENT_NOTE_TYPES,
} from '../../config/studentNotesConfig';
import type { StudentNote, StudentNoteFormValues, StudentNoteType } from '@/types/studentNotes';
import { btnPrimary, btnSecondary, input, label } from '@/styles/theme';

interface StudentNoteFormProps {
  values: StudentNoteFormValues;
  saving?: boolean;
  isEditing?: boolean;
  onChange: (values: StudentNoteFormValues) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export default function StudentNoteForm({
  values,
  saving = false,
  isEditing = false,
  onChange,
  onCancel,
  onSubmit,
}: StudentNoteFormProps) {
  const { t } = useTranslation();

  const typeOptions = STUDENT_NOTE_TYPES.map((type) => ({
    value: type,
    label: t(`AdminNotes.types.${type}`),
  }));

  const handleTypeChange = (nextType: StudentNoteType) => {
    onChange({
      ...values,
      type: nextType,
      color: defaultColorForStudentNoteType(nextType),
    });
  };

  return (
    <div className='mt-4 rounded-lg border border-[var(--color-border)] bg-white p-3 dark:bg-[var(--color-surface-elevated)] sm:p-4'>
      <h6 className='mb-3 text-sm font-semibold'>
        {isEditing ? t('StudentNotes.editTitle') : t('StudentNotes.createTitle')}
      </h6>
      <div className='space-y-3'>
        <Select
          label={t('StudentNotes.type')}
          value={values.type}
          onChange={(value) => handleTypeChange((value || 'info') as StudentNoteType)}
          options={typeOptions}
          clearable={false}
        />
        <div>
          <label className={label}>{t('StudentNotes.body')}</label>
          <textarea
            className={`${input} min-h-[90px] resize-y`}
            value={values.body}
            onChange={(event) => onChange({ ...values, body: event.target.value })}
            placeholder={t('StudentNotes.placeholder')}
            rows={3}
          />
        </div>
        <StudentNoteAudienceFields
          audienceRoles={values.audience_roles}
          audienceUsers={values.audience_users}
          disabled={saving}
          onRolesChange={(audience_roles) => onChange({ ...values, audience_roles })}
          onUsersChange={(audience_users) =>
            onChange({
              ...values,
              audience_users,
              audience_user_ids: audience_users.map((user) => user.id),
            })
          }
        />
        <label className='flex items-center gap-2 text-sm text-[var(--color-text-secondary)]'>
          <input
            type='checkbox'
            checked={values.is_active}
            onChange={(event) => onChange({ ...values, is_active: event.target.checked })}
            disabled={saving}
          />
          {t('StudentNotes.isActive')}
        </label>
        <div>
          <p className={`mb-2 text-sm font-medium ${label}`}>{t('StudentNotes.color')}</p>
          <CourseColorPicker
            value={values.color}
            onChange={(color) => onChange({ ...values, color })}
            disabled={saving}
          />
        </div>
        <div className='flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end'>
          <button type='button' className={`${btnSecondary} w-full sm:w-auto`} onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button
            type='button'
            className={`${btnPrimary} w-full sm:w-auto`}
            disabled={saving}
            onClick={onSubmit}
          >
            {saving ? <Loader2 size={14} className='animate-spin' /> : null}
            {isEditing ? t('StudentNotes.save') : t('StudentNotes.add')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function buildStudentNoteFormValues(
  type: StudentNoteType = 'info',
  overrides: Partial<StudentNoteFormValues> = {},
): StudentNoteFormValues {
  return {
    body: '',
    type,
    color: defaultColorForStudentNoteType(type),
    is_active: true,
    audience_roles: [],
    audience_user_ids: [],
    audience_users: [],
    ...overrides,
  };
}

export function buildStudentNoteFormValuesFromNote(note: StudentNote): StudentNoteFormValues {
  return buildStudentNoteFormValues(note.type, {
    body: note.body,
    color: note.color ?? defaultColorForStudentNoteType(note.type),
    is_active: note.is_active,
    audience_roles: note.audience_roles ?? [],
    audience_user_ids: note.audience_user_ids ?? [],
    audience_users: note.audience_users ?? [],
  });
}
