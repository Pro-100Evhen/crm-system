import { useMemo, useState } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import CourseColorPicker from '@/features/admin/components/courses/CourseColorPicker';
import CreatableOptionField from '@/features/admin/components/courses/CreatableOptionField';
import { useCourseFormSuggestionOptions } from '@/features/admin/hooks/courses/useCourseFormSuggestionOptions';
import type { CourseFormValues } from '@/features/admin/schemas/courseFormSchema';
import type { Teacher } from '@/types/admin';
import type { AdminCourse } from '@/types/courses';
import { SkeletonModalForm } from '@/components/ui/Skeleton';
import {
  btnPrimary,
  btnSecondary,
  input,
  label,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  panelInset,
  muted,
  textPrimary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

export interface CourseFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  loading: boolean;
  submitting: boolean;
  form: UseFormReturn<CourseFormValues>;
  teachers: Teacher[];
  courses?: AdminCourse[];
  onClose: () => void;
  onSubmit: () => void;
}

function CourseFormModalLoading() {
  return <SkeletonModalForm rows={6} />;
}

interface CourseFormFieldsProps {
  mode: 'create' | 'edit';
  submitting: boolean;
  form: UseFormReturn<CourseFormValues>;
  teachers: Teacher[];
  courses?: AdminCourse[];
  onClose: () => void;
  onSubmit: () => void;
}

function CourseFormFields(props: CourseFormFieldsProps) {
  const { t } = useTranslation();
  const { mode, submitting, form, teachers, courses = [], onClose, onSubmit } = props;
  const { categorySuggestions, levelSuggestions, removeCategorySuggestion, removeLevelSuggestion } =
    useCourseFormSuggestionOptions(courses);
  const [teacherSearch, setTeacherSearch] = useState('');
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedTeacherId = watch('teacher_id');
  const selectedColor = watch('color');

  const filteredTeachers = useMemo(() => {
    const query = teacherSearch.trim().toLowerCase();
    if (!query) {
      return teachers;
    }

    return teachers.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(query) || teacher.email.toLowerCase().includes(query),
    );
  }, [teacherSearch, teachers]);

  const selectTeacher = (teacherId: number) => {
    setValue('teacher_id', selectedTeacherId === teacherId ? null : teacherId, {
      shouldValidate: true,
      shouldDirty: true,
    });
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
          <label htmlFor='course-name' className={label}>
            {t('CoursesTab.form.name')}
          </label>
          <input id='course-name' {...register('name')} className={input} autoFocus />
          {errors.name ? <p className='mt-1 text-xs text-red-600'>{errors.name.message}</p> : null}
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <Controller
            name='category'
            control={control}
            render={({ field }) => (
              <CreatableOptionField
                id='course-category'
                label={t('CoursesTab.form.category')}
                value={field.value}
                onChange={field.onChange}
                suggestions={categorySuggestions}
                placeholder={t('CoursesTab.form.categoryPlaceholder')}
                hint={t('CoursesTab.form.categoryCustomHint')}
                error={errors.category?.message}
                disabled={submitting}
                onRemoveSuggestion={removeCategorySuggestion}
              />
            )}
          />

          <Controller
            name='level'
            control={control}
            render={({ field }) => (
              <CreatableOptionField
                id='course-level'
                label={t('CoursesTab.form.level')}
                value={field.value}
                onChange={field.onChange}
                suggestions={levelSuggestions}
                placeholder={t('CoursesTab.form.levelPlaceholder')}
                hint={t('CoursesTab.form.levelCustomHint')}
                error={errors.level?.message}
                disabled={submitting}
                onRemoveSuggestion={removeLevelSuggestion}
              />
            )}
          />
        </div>

        <div>
          <label htmlFor='course-code' className={label}>
            {t('CoursesTab.form.code')}
          </label>
          <input id='course-code' {...register('code')} className={input} />
          <p className={`mt-1 text-xs ${muted}`}>{t('CoursesTab.form.codeHint')}</p>
          {errors.code ? <p className='mt-1 text-xs text-red-600'>{errors.code.message}</p> : null}
        </div>

        <div>
          <label htmlFor='course-description' className={label}>
            {t('CoursesTab.form.description')}
          </label>
          <textarea
            id='course-description'
            rows={3}
            {...register('description')}
            className={`${input} resize-y`}
          />
          {errors.description ? (
            <p className='mt-1 text-xs text-red-600'>{errors.description.message}</p>
          ) : null}
        </div>

        <div>
          <p className={label}>{t('CoursesTab.form.color')}</p>
          <Controller
            name='color'
            control={control}
            render={({ field }) => (
              <CourseColorPicker
                value={field.value}
                onChange={field.onChange}
                disabled={submitting}
              />
            )}
          />
          {selectedColor ? (
            <p className={`mt-2 text-xs ${muted}`}>
              {t('CoursesTab.form.colorSelected', { color: selectedColor })}
            </p>
          ) : null}
          {errors.color ? (
            <p className='mt-1 text-xs text-red-600'>{errors.color.message}</p>
          ) : null}
        </div>

        <div>
          <div className='mb-2 flex items-center justify-between gap-3'>
            <label className={label}>{t('CoursesTab.form.teachers')}</label>
            <span className={`text-xs font-medium ${muted}`}>
              {selectedTeacherId
                ? t('CoursesTab.form.teacherSelected')
                : t('CoursesTab.form.teacherNotSelected')}
            </span>
          </div>
          <input
            type='search'
            value={teacherSearch}
            onChange={(event) => setTeacherSearch(event.target.value)}
            placeholder={t('CoursesTab.form.teachersSearch')}
            className={`${input} mb-2`}
          />
          <div
            className={`max-h-48 space-y-1 overflow-y-auto rounded-xl border border-[var(--color-border)] ${panelInset} p-2`}
          >
            {filteredTeachers.length === 0 ? (
              <p className={`px-2 py-3 text-center text-xs ${muted}`}>
                {t('CoursesTab.form.teachersEmpty')}
              </p>
            ) : (
              filteredTeachers.map((teacher) => {
                const teacherId = Number(teacher.id);
                const checked = selectedTeacherId === teacherId;
                return (
                  <label
                    key={teacher.id}
                    className='flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-[var(--color-surface-elevated)]'
                  >
                    <input
                      type='radio'
                      name='course-teacher'
                      checked={checked}
                      onChange={() => selectTeacher(teacherId)}
                      className='border-[var(--color-border)] text-blue-600 focus:ring-blue-500 dark:text-blue-400'
                    />
                    <span className='min-w-0 flex-1'>
                      <span className={`block truncate text-sm font-medium ${textPrimary}`}>
                        {teacher.name}
                      </span>
                      <span className={`block truncate text-xs ${muted}`}>{teacher.email}</span>
                    </span>
                  </label>
                );
              })
            )}
          </div>
          <p className={`mt-1 text-xs ${muted}`}>
            {mode === 'edit'
              ? t('CoursesTab.form.teachersEditHint')
              : t('CoursesTab.form.teachersHint')}
          </p>
        </div>
      </div>

      <div className={`${modalFooter} justify-end gap-2 px-5 py-4`}>
        <button type='button' onClick={onClose} className={btnSecondary} disabled={submitting}>
          {t('CoursesTab.form.cancel')}
        </button>
        <button type='submit' className={btnPrimary} disabled={submitting}>
          {submitting ? <Loader2 size={16} className='animate-spin' /> : null}
          {mode === 'edit' ? t('CoursesTab.form.update') : t('CoursesTab.form.save')}
        </button>
      </div>
    </form>
  );
}

export default function CourseFormModal(props: CourseFormModalProps) {
  const { t } = useTranslation();
  const { open, mode, loading, onClose } = props;

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('CoursesTab.form.close')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} max-h-[90vh] max-w-lg shadow-xl`}
        role='dialog'
        aria-modal='true'
      >
        <div className={`${modalHeader} items-start`}>
          <div>
            <h3 className={`text-lg font-bold ${textPrimary}`}>
              {mode === 'edit' ? t('CoursesTab.form.editTitle') : t('CoursesTab.form.createTitle')}
            </h3>
            <p className={`mt-1 text-sm ${muted}`}>{t('CoursesTab.form.subtitle')}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-secondary)]'
            aria-label={t('CoursesTab.form.close')}
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <CourseFormModalLoading />
        ) : (
          <CourseFormFields
            mode={mode}
            submitting={props.submitting}
            form={props.form}
            teachers={props.teachers}
            courses={props.courses}
            onClose={props.onClose}
            onSubmit={props.onSubmit}
          />
        )}
      </div>
    </div>,
    getModalRoot(),
  );
}
