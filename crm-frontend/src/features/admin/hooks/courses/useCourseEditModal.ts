import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import { rememberCourseFormSuggestions } from '@/features/admin/lib/courseFormSuggestionsStorage';
import type { CourseFormModalProps } from '@/features/admin/components/courses/CourseFormModal';
import {
  createCourseFormSchema,
  emptyCourseFormValues,
  type CourseFormValues,
} from '@/features/admin/schemas/courseFormSchema';
import { fetchAdminCourse } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { useAdminTeachers } from '@/hooks/queries/useAdminTeachers';
import { useUpdateAdminCourse } from '@/hooks/queries/useAdminCourseMutations';
import type { AdminCourse } from '@/types/courses';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';

function courseToFormValues(course: AdminCourse): CourseFormValues {
  return {
    name: course.name,
    category: course.category,
    level: course.level,
    code: course.code ?? '',
    description: course.description ?? '',
    color: course.color ?? emptyCourseFormValues.color,
    teacher_id: course.teacher_id ?? course.teacher?.id ?? null,
  };
}

export function useCourseEditModal(courses: AdminCourse[] = []) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState<number | null>(null);

  const schema = useMemo(() => createCourseFormSchema(t), [t]);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyCourseFormValues,
  });

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: adminKeys.courseDetail(courseId ?? 0),
    queryFn: () => fetchAdminCourse(courseId!),
    enabled: open && courseId !== null,
  });

  const { data: teachers = [], isLoading: teachersLoading } = useAdminTeachers();

  useEffect(() => {
    if (course) {
      form.reset(courseToFormValues(course));
    }
  }, [course, form]);

  const close = useCallback(() => {
    setOpen(false);
    setCourseId(null);
    form.reset(emptyCourseFormValues);
  }, [form]);

  const updateMutation = useUpdateAdminCourse();

  const openEdit = useCallback((target: AdminCourse) => {
    setCourseId(target.id);
    setOpen(true);
  }, []);

  const submit = form.handleSubmit(async (values) => {
    if (courseId === null) {
      return;
    }

    const code = values.code?.trim();
    const description = values.description?.trim();

    try {
      await updateMutation.mutateAsync({
        courseId,
        payload: {
          name: values.name.trim(),
          category: values.category.trim(),
          level: values.level.trim(),
          code: code || undefined,
          description: description || undefined,
          color: values.color,
          teacher_id: values.teacher_id,
        },
      });
      rememberCourseFormSuggestions(values.category.trim(), values.level.trim());
      notify(t('CoursesTab.form.updateSuccess'), 'success');
      close();
    } catch (error) {
      notify(getApiErrorMessage(error, t('CoursesTab.form.saveError')), 'error');
    }
  });

  const modalProps: CourseFormModalProps = {
    open,
    mode: 'edit',
    loading: courseLoading || (open && teachersLoading),
    submitting: updateMutation.isPending,
    form,
    teachers,
    courses,
    onClose: close,
    onSubmit: () => void submit(),
  };

  return {
    modalProps,
    openEdit,
  };
}
