import { useEffect, useMemo, useState } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import type { GroupFormValues } from '@/features/admin/schemas/groupFormSchema';
import type { AdminGroupDetail } from '@/types/admin';
import Select from '@/components/ui/Select';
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
import { SkeletonModalForm } from '@/components/ui/Skeleton';

interface TeacherOption {
  id: number;
  name: string;
}

interface StudentOption {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string | null;
}

function studentDisplayName(student: StudentOption): string {
  const fromParts = `${student.first_name ?? ''} ${student.last_name ?? ''}`.trim();
  return fromParts || student.name?.trim() || student.email?.trim() || `#${student.id}`;
}

export interface GroupFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  loading: boolean;
  submitting: boolean;
  loadError?: boolean;
  form: UseFormReturn<GroupFormValues>;
  teachers: TeacherOption[];
  students: StudentOption[];
  groupDetail?: AdminGroupDetail;
  onClose: () => void;
  onSubmit: () => void;
}

function GroupFormModalLoading() {
  return <SkeletonModalForm rows={6} />;
}

function GroupFormModalLoadError() {
  const { t } = useTranslation();

  return (
    <div className='px-5 py-10 text-center text-sm text-red-600'>
      {t('GroupsTab.form.loadError')}
    </div>
  );
}

interface GroupFormFieldsProps {
  mode: 'create' | 'edit';
  submitting: boolean;
  form: UseFormReturn<GroupFormValues>;
  teachers: TeacherOption[];
  students: StudentOption[];
  groupDetail?: AdminGroupDetail;
  onClose: () => void;
  onSubmit: () => void;
}

function GroupFormFields(props: GroupFormFieldsProps) {
  const { t } = useTranslation();
  const { mode, submitting, form, teachers, students, groupDetail, onClose, onSubmit } = props;
  const [studentSearch, setStudentSearch] = useState('');
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedStudentIds = watch('student_ids');
  const maxStudents = watch('max_students');
  const showProgress = mode === 'edit' && groupDetail?.progress != null;

  const filteredStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) {
      return students;
    }

    return students.filter((student) => {
      const fullName = studentDisplayName(student).toLowerCase();
      const email = (student.email ?? '').toLowerCase();
      return fullName.includes(query) || email.includes(query);
    });
  }, [studentSearch, students]);

  const toggleStudent = (studentId: number) => {
    const current = new Set(selectedStudentIds);
    if (current.has(studentId)) {
      current.delete(studentId);
    } else {
      current.add(studentId);
    }
    setValue('student_ids', [...current], { shouldValidate: true, shouldDirty: true });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className='flex min-h-0 flex-1 flex-col'
    >
      <div className='space-y-4 overflow-y-auto px-5 py-5'>
        <div>
          <label htmlFor='group-name' className={label}>
            {t('GroupsTab.form.name')}
          </label>
          <input id='group-name' {...register('name')} className={input} autoFocus />
          {errors.name ? <p className='mt-1 text-xs text-red-600'>{errors.name.message}</p> : null}
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <div>
            <Controller
              name='teacher_id'
              control={control}
              render={({ field }) => (
                <Select
                  id='group-teacher'
                  label={t('GroupsTab.form.teacher')}
                  value={field.value > 0 ? field.value : ''}
                  onChange={(value) => field.onChange(value === '' ? 0 : Number(value))}
                  options={teachers.map((teacher) => ({
                    value: teacher.id,
                    label: teacher.name,
                  }))}
                  placeholder={t('GroupsTab.form.teacherPlaceholder')}
                />
              )}
            />
            {errors.teacher_id ? (
              <p className='mt-1 text-xs text-red-600'>{errors.teacher_id.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor='group-max-students' className={label}>
              {t('GroupsTab.form.maxStudents')}
            </label>
            <input
              id='group-max-students'
              type='number'
              min={1}
              max={100}
              {...register('max_students', { valueAsNumber: true })}
              className={input}
            />
            {errors.max_students ? (
              <p className='mt-1 text-xs text-red-600'>{errors.max_students.message}</p>
            ) : null}
          </div>
        </div>

        <div>
          <Controller
            name='status'
            control={control}
            render={({ field }) => (
              <Select
                id='group-status'
                label={t('GroupsTab.form.status')}
                value={field.value}
                onChange={(value) => {
                  if (value === 'pending' || value === 'active') {
                    field.onChange(value);
                  }
                }}
                options={[
                  { value: 'pending', label: t('GroupsTab.form.statusPending') },
                  { value: 'active', label: t('GroupsTab.form.statusActive') },
                ]}
              />
            )}
          />
          <p className='mt-1 text-xs text-slate-500'>{t('GroupsTab.form.statusHint')}</p>
          {errors.status ? (
            <p className='mt-1 text-xs text-red-600'>{errors.status.message}</p>
          ) : null}
        </div>

        {showProgress ? (
          <div className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-3'>
            <p className='text-xs font-bold uppercase tracking-wide text-slate-500'>
              {t('GroupsTab.form.progress')}
            </p>
            <p className='mt-1 text-sm font-semibold text-slate-900'>{groupDetail?.progress}%</p>
            <p className='mt-1 text-xs text-slate-500'>{t('GroupsTab.form.progressHint')}</p>
          </div>
        ) : null}

        <div>
          <div className='mb-2 flex items-center justify-between gap-3'>
            <label className={label}>{t('GroupsTab.form.students')}</label>
            <span className='text-xs font-medium text-slate-500'>
              {t('GroupsTab.form.studentsSelected', {
                count: selectedStudentIds.length,
                max: maxStudents,
              })}
            </span>
          </div>
          <input
            type='search'
            value={studentSearch}
            onChange={(event) => setStudentSearch(event.target.value)}
            placeholder={t('GroupsTab.form.studentsSearch')}
            className={`${input} mb-2`}
          />
          <div className='max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2'>
            {filteredStudents.length === 0 ? (
              <p className='px-2 py-3 text-center text-xs text-slate-500'>
                {t('GroupsTab.form.studentsEmpty')}
              </p>
            ) : (
              filteredStudents.map((student) => {
                const checked = selectedStudentIds.includes(student.id);
                return (
                  <label
                    key={student.id}
                    className='flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-white'
                  >
                    <input
                      type='checkbox'
                      checked={checked}
                      onChange={() => toggleStudent(student.id)}
                      className='rounded border-slate-300 text-blue-600 focus:ring-blue-500'
                    />
                    <span className='min-w-0 flex-1'>
                      <span className='block truncate text-sm font-medium text-slate-900'>
                        {studentDisplayName(student)}
                      </span>
                      <span className='block truncate text-xs text-slate-500'>{student.email}</span>
                    </span>
                  </label>
                );
              })
            )}
          </div>
          {errors.student_ids ? (
            <p className='mt-1 text-xs text-red-600'>{errors.student_ids.message}</p>
          ) : null}
        </div>
      </div>

      <div className='flex justify-end gap-2 border-t border-slate-100 px-5 py-4'>
        <button type='button' onClick={onClose} className={btnSecondary} disabled={submitting}>
          {t('GroupsTab.form.cancel')}
        </button>
        <button type='submit' className={btnPrimary} disabled={submitting}>
          {submitting ? <Loader2 size={16} className='animate-spin' /> : null}
          {t('GroupsTab.form.save')}
        </button>
      </div>
    </form>
  );
}

function resolveGroupFormModalBody(props: GroupFormModalProps) {
  if (props.loading) {
    return <GroupFormModalLoading />;
  }

  if (props.loadError) {
    return <GroupFormModalLoadError />;
  }

  return (
    <GroupFormFields
      mode={props.mode}
      submitting={props.submitting}
      form={props.form}
      teachers={props.teachers}
      students={props.students}
      groupDetail={props.groupDetail}
      onClose={props.onClose}
      onSubmit={props.onSubmit}
    />
  );
}

const FORM_TITLE_KEYS = {
  create: 'GroupsTab.form.createTitle',
  edit: 'GroupsTab.form.editTitle',
} as const;

export default function GroupFormModal(props: GroupFormModalProps) {
  const { t } = useTranslation();
  const { open, mode, onClose } = props;

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const title = t(FORM_TITLE_KEYS[mode]);

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <div className={modalOverlay} aria-label={t('GroupsTab.form.close')} onClick={onClose} />
      <div
        className={`${modalPanel} max-h-[90vh] max-w-2xl overflow-hidden`}
        role='dialog'
        aria-modal='true'
      >
        <div className={`${modalHeader} items-start`}>
          <div>
            <h3 className={`text-lg font-bold ${textPrimary}`}>{title}</h3>
            <p className={`mt-1 text-sm ${muted}`}>{t('GroupsTab.form.subtitle')}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className={`rounded-lg p-2 ${muted} transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
            aria-label={t('GroupsTab.form.close')}
          >
            <X size={18} />
          </button>
        </div>

        {resolveGroupFormModalBody(props)}
      </div>
    </div>,
    getModalRoot(),
  );
}
