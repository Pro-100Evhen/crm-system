import { useCallback, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';

import { rememberCourseFormSuggestions } from '@/features/admin/lib/courseFormSuggestionsStorage';
import type { CourseFormModalProps } from '@/features/admin/components/courses/CourseFormModal';
import {
  createCourseFormSchema,
  emptyCourseFormValues,
  type CourseFormValues,
} from '@/features/admin/schemas/courseFormSchema';
import { useAdminTeachers } from '@/hooks/queries/useAdminTeachers';
import { useCreateAdminCourse } from '@/hooks/queries/useAdminCourseMutations';
import type { AdminCourse } from '@/types/courses';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';

export function useCourseCreateModal(courses: AdminCourse[] = []) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const schema = useMemo(() => createCourseFormSchema(t), [t]);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyCourseFormValues,
  });

  const { data: teachers = [], isLoading: teachersLoading } = useAdminTeachers();

  const close = useCallback(() => {
    setOpen(false);
    form.reset(emptyCourseFormValues);
  }, [form]);

  const createMutation = useCreateAdminCourse();

  const openCreate = useCallback(() => {
    form.reset(emptyCourseFormValues);
    setOpen(true);
  }, [form]);

  const submit = form.handleSubmit(async (values) => {
    const code = values.code?.trim();
    const description = values.description?.trim();

    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        category: values.category.trim(),
        level: values.level.trim(),
        code: code || undefined,
        description: description || undefined,
        color: values.color,
        teacher_id: values.teacher_id,
      });
      rememberCourseFormSuggestions(values.category.trim(), values.level.trim());
      notify(t('CoursesTab.form.createSuccess'), 'success');
      close();
    } catch (error) {
      notify(getApiErrorMessage(error, t('CoursesTab.form.saveError')), 'error');
    }
  });

  const modalProps: CourseFormModalProps = {
    open,
    mode: 'create',
    loading: open && teachersLoading,
    submitting: createMutation.isPending,
    form,
    teachers,
    courses,
    onClose: close,
    onSubmit: () => void submit(),
  };

  return {
    modalProps,
    openCreate,
  };
}
