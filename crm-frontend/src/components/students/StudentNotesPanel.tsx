import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import StudentNoteCard from '@/components/students/StudentNoteCard';
import StudentNoteForm, {
  buildStudentNoteFormValues,
  buildStudentNoteFormValuesFromNote,
} from '@/components/students/StudentNoteForm';
import { STUDENT_NOTE_TYPES } from '../../config/studentNotesConfig';
import {
  canUserEditStudentNote,
  canUserManageStudentNotes,
} from '../../lib/students/studentNotePermissions';
import { useStudentNoteMutations, useStudentNotes } from '@/hooks/queries/useStudentNotes';
import { useAuth } from '@/context/AuthContext';
import type { StudentNote, StudentNoteType } from '@/types/studentNotes';
import { btnSecondary, muted } from '@/styles/theme';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';

interface StudentNotesPanelProps {
  studentId: number;
  readOnly?: boolean;
  compact?: boolean;
}

export default function StudentNotesPanel({
  studentId,
  readOnly = false,
  compact = false,
}: StudentNotesPanelProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isLoading, isError } = useStudentNotes(studentId);
  const grouped = data?.grouped;
  const activeCount = data?.activeCount ?? 0;
  const mutations = useStudentNoteMutations(studentId);
  const canManageNotes = canUserManageStudentNotes(user, readOnly);

  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<StudentNote | null>(null);
  const [form, setForm] = useState(() => buildStudentNoteFormValues());

  const resetFormState = useCallback(() => {
    setFormOpen(false);
    setEditingNote(null);
    setForm(buildStudentNoteFormValues());
  }, []);

  useEffect(() => {
    resetFormState();
  }, [studentId, resetFormState]);

  const totalCount = useMemo(
    () => STUDENT_NOTE_TYPES.reduce((sum, type) => sum + (grouped?.[type]?.length ?? 0), 0),
    [grouped],
  );

  const openCreate = (type: StudentNoteType = 'info') => {
    setEditingNote(null);
    setForm(buildStudentNoteFormValues(type));
    setFormOpen(true);
  };

  const openEdit = (note: StudentNote) => {
    setFormOpen(false);
    setEditingNote(note);
    setForm(buildStudentNoteFormValuesFromNote(note));
  };

  const submit = async () => {
    const body = form.body.trim();
    if (!body) {
      toast.error(t('StudentNotes.bodyRequired'));
      return;
    }

    try {
      if (editingNote) {
        await mutations.update.mutateAsync({
          noteId: editingNote.id,
          payload: {
            body,
            type: form.type,
            color: form.color,
            is_active: form.is_active,
            audience_roles: form.audience_roles,
            audience_user_ids: form.audience_user_ids,
          },
        });
        toast.success(t('StudentNotes.updateSuccess'));
      } else {
        await mutations.create.mutateAsync({
          body,
          type: form.type,
          color: form.color,
          is_active: form.is_active,
          audience_roles: form.audience_roles,
          audience_user_ids: form.audience_user_ids,
        });
        toast.success(t('StudentNotes.createSuccess'));
      }
      resetFormState();
    } catch (error) {
      handleApiError(error, t('StudentNotes.saveError'));
    }
  };

  const handleDelete = async (note: StudentNote) => {
    if (!window.confirm(t('StudentNotes.deleteConfirm'))) {
      return;
    }

    try {
      await mutations.remove.mutateAsync(note.id);
      toast.success(t('StudentNotes.deleteSuccess'));
      if (editingNote?.id === note.id) {
        resetFormState();
      }
    } catch (error) {
      handleApiError(error, t('StudentNotes.deleteError'));
    }
  };

  const saving = mutations.create.isPending || mutations.update.isPending;
  const showForm = (formOpen || editingNote) && !readOnly;

  return (
    <section
      className={`rounded-lg border border-amber-200/70 bg-amber-50/50 dark:border-amber-500/25 dark:bg-amber-500/5 ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      <div className='mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-2'>
          <StickyNote size={16} className='text-amber-600 dark:text-amber-400' />
          <h5 className='text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-100'>
            {t('StudentNotes.title')}
          </h5>
          {activeCount > 0 ? (
            <span className='rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'>
              {t('StudentNotes.activeCount', { count: activeCount })}
            </span>
          ) : null}
        </div>
        {canManageNotes ? (
          <button
            type='button'
            className={`${btnSecondary} w-full text-xs sm:w-auto`}
            onClick={() => openCreate()}
          >
            <Plus size={14} />
            {t('StudentNotes.add')}
          </button>
        ) : null}
      </div>
      <p className={`mb-4 hidden text-xs sm:block ${muted}`}>{t('StudentNotes.hint')}</p>

      {isLoading ? (
        <div className='flex items-center gap-2 text-sm text-[var(--color-text-muted)]'>
          <Loader2 size={16} className='animate-spin' />
          {t('StudentNotes.loading')}
        </div>
      ) : isError ? (
        <p className='text-sm text-red-600'>{t('StudentNotes.loadError')}</p>
      ) : totalCount === 0 && !showForm ? (
        <p className={`text-sm ${muted}`}>{t('StudentNotes.empty')}</p>
      ) : (
        <div className='space-y-4'>
          {STUDENT_NOTE_TYPES.filter((type) => (grouped?.[type]?.length ?? 0) > 0).map((type) => {
            const notes = grouped?.[type] ?? [];

            return (
              <div
                key={type}
                className='rounded-lg border border-[var(--color-border-subtle)] bg-white/70 p-3 dark:bg-[var(--color-surface-elevated)]/80'
              >
                <div className='mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                  <h6 className='text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]'>
                    {t(`AdminNotes.types.${type}`)}
                    <span className={`ml-2 font-normal normal-case ${muted}`}>
                      ({notes.length})
                    </span>
                  </h6>
                  {canManageNotes ? (
                    <button
                      type='button'
                      className={`${btnSecondary} w-full text-[11px] sm:w-auto`}
                      onClick={() => openCreate(type)}
                    >
                      <Plus size={12} />
                      {t('StudentNotes.addToType')}
                    </button>
                  ) : null}
                </div>

                <div className='space-y-2'>
                  {notes.map((note) => (
                    <StudentNoteCard
                      key={note.id}
                      note={note}
                      canEdit={canUserEditStudentNote(user, note, !canManageNotes)}
                      onEdit={openEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm ? (
        <StudentNoteForm
          values={form}
          saving={saving}
          isEditing={editingNote != null}
          onChange={setForm}
          onCancel={resetFormState}
          onSubmit={() => void submit()}
        />
      ) : null}
    </section>
  );
}
