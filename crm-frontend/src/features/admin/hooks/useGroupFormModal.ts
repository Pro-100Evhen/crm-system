import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';

import type { AdminGroup } from '@/types/admin';
import {
  createGroupFormSchema,
  emptyGroupFormValues,
  type GroupFormValues,
} from '@/features/admin/schemas/groupFormSchema';
import {
  useAdminGroupDetail,
  useCreateAdminGroup,
  useUpdateAdminGroup,
} from '@/hooks/queries/useAdminGroupMutations';
import { getAdminTeachers } from '@/api/schedule';
import { fetchStudents } from '@/api/students';
import { useQuery } from '@tanstack/react-query';
import { getApiErrorMessage } from '@/errors';
import type { GroupFormModalProps } from '@/features/admin/components/groups/GroupFormModal';
import { notify } from '@/utils/notify';

type GroupFormMode = 'create' | 'edit';

export function useGroupFormModal() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<GroupFormMode>('create');
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);

  const schema = useMemo(() => createGroupFormSchema(t), [t]);

  const form = useForm<GroupFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyGroupFormValues,
  });

  const { data: teachers = [], isLoading: teachersLoading } = useQuery({
    queryKey: ['admin', 'group-form', 'teachers'],
    queryFn: getAdminTeachers,
    enabled: open,
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['admin', 'group-form', 'students'],
    queryFn: fetchStudents,
    enabled: open,
  });

  const {
    data: groupDetail,
    isLoading: groupLoading,
    isError: groupLoadError,
  } = useAdminGroupDetail(editingGroupId, open && mode === 'edit');

  const createMutation = useCreateAdminGroup();
  const updateMutation = useUpdateAdminGroup();

  const openCreate = useCallback(() => {
    setMode('create');
    setEditingGroupId(null);
    form.reset(emptyGroupFormValues);
    setOpen(true);
  }, [form]);

  const openEdit = useCallback(
    (group: AdminGroup) => {
      setMode('edit');
      setEditingGroupId(group.id);
      form.reset(emptyGroupFormValues);
      setOpen(true);
    },
    [form],
  );

  const close = useCallback(() => {
    setOpen(false);
    setEditingGroupId(null);
    form.reset(emptyGroupFormValues);
  }, [form]);

  useEffect(() => {
    if (!open || mode !== 'edit' || !groupDetail) {
      return;
    }

    form.reset({
      name: groupDetail.name,
      teacher_id: groupDetail.teacher_id ?? groupDetail.teacher?.id ?? 0,
      max_students: groupDetail.max_students ?? 20,
      status: groupDetail.status === 'active' ? 'active' : 'pending',
      student_ids: (groupDetail.students ?? []).map((student) => student.id),
    });
  }, [open, mode, groupDetail, form]);

  const submit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      teacher_id: values.teacher_id,
      max_students: values.max_students,
      status: values.status,
      student_ids: values.student_ids,
    };

    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(payload);
        notify(t('GroupsTab.form.createSuccess'), 'success');
      } else if (editingGroupId != null) {
        await updateMutation.mutateAsync({ groupId: editingGroupId, payload });
        notify(t('GroupsTab.form.updateSuccess'), 'success');
      }
      close();
    } catch (error) {
      notify(getApiErrorMessage(error, t('GroupsTab.form.saveError')), 'error');
    }
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = (mode === 'edit' && groupLoading) || teachersLoading || studentsLoading;

  const modalProps: GroupFormModalProps = {
    open,
    mode,
    loading: isLoading,
    submitting: isSubmitting,
    loadError: groupLoadError,
    form,
    teachers,
    students,
    groupDetail,
    onClose: close,
    onSubmit: () => void submit(),
  };

  return {
    modalProps,
    openCreate,
    openEdit,
  };
}
