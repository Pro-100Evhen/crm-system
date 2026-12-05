import { useCallback, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { createStaffUser } from '@/api/admin';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { filterBySearchQuery } from '@/features/admin/lib/adminSearch';
import { formatAdminQueryError } from '@/features/admin/lib/adminQueryError';
import {
  computeTeachersPageStats,
  filterTeachersByGroupPresence,
  mergeTeachersWorkload,
  sortTeachers,
} from '@/features/admin/lib/teachersList';
import {
  createTeacherSchema,
  type CreateTeacherValues,
} from '@/features/admin/schemas/teacherSchemas';
import type { TeachersFilter, TeachersSort } from '@/types/admin';
import { useAdminTeachers } from '@/hooks/queries/useAdminTeachers';
import { useAdminArchivedGroups } from '@/hooks/queries/useAdminArchivedGroups';
import { useTeacherWorkload } from '@/hooks/queries/useTeacherWorkload';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import { getApiErrorMessage, logError } from '@/errors';
import { notify } from '@/utils/notify';
import { workloadPeriodBounds } from '@/utils/workloadPeriod';

export function useTeachersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: teachers = [], isLoading, isFetching, isError, error } = useAdminTeachers();

  const weekFrom = useMemo(() => workloadPeriodBounds('week', new Date()).from, []);
  const { data: workload, isFetching: workloadFetching } = useTeacherWorkload(
    'week',
    weekFrom,
    undefined,
    !isLoading,
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<TeachersFilter>('all');
  const [sort, setSortState] = useState<TeachersSort>('name');

  const setSort = useCallback((value: TeachersSort) => {
    setSortState(value);
  }, []);
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const { data: archivedGroups = [] } = useAdminArchivedGroups(!isLoading);

  const teacherSchema = useMemo(() => createTeacherSchema(t), [t]);

  const createForm = useForm<CreateTeacherValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      specialization: '',
      weekly_load: 18,
    },
  });

  const teachersWithWorkload = useMemo(
    () => mergeTeachersWorkload(teachers, workload),
    [teachers, workload],
  );

  const stats = useMemo(
    () => computeTeachersPageStats(teachersWithWorkload, workload),
    [teachersWithWorkload, workload],
  );

  const filteredTeachers = useMemo(() => {
    const searched = filterBySearchQuery(teachersWithWorkload, searchQuery, (teacher) =>
      [
        teacher.name,
        teacher.email,
        teacher.role,
        ...teacher.groups.map((group) => group.name),
      ].join(' '),
    );
    const filtered = filterTeachersByGroupPresence(searched, groupFilter);
    return sortTeachers(filtered, sort);
  }, [groupFilter, searchQuery, sort, teachersWithWorkload]);

  const errorMessage = isError
    ? formatAdminQueryError(error, t('TeachersTab.loadError', 'Не вдалося завантажити викладачів.'))
    : null;

  const toggleTeacher = useCallback((teacherId: string) => {
    setExpandedTeacherId((current) => (current === teacherId ? null : teacherId));
  }, []);

  const openCreateModal = useCallback(() => {
    createForm.reset({
      name: '',
      email: '',
      password: '',
      specialization: '',
      weekly_load: 18,
    });
    setCreateModalOpen(true);
  }, [createForm]);

  const closeCreateModal = useCallback(() => {
    setCreateModalOpen(false);
  }, []);

  const openArchiveModal = useCallback(() => {
    setArchiveModalOpen(true);
  }, []);

  const closeArchiveModal = useCallback(() => {
    setArchiveModalOpen(false);
  }, []);

  const submitCreateTeacher = createForm.handleSubmit(async (values) => {
    setCreateLoading(true);
    try {
      await createStaffUser({
        name: values.name,
        email: values.email,
        password: values.password,
        role: 'teacher',
        specialization: values.specialization?.trim() || undefined,
        weekly_load: values.weekly_load,
      });
      await queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      notify(t('TeachersTab.createSuccess', 'Викладача додано'), 'success');
      setCreateModalOpen(false);
      createForm.reset();
    } catch (submitError) {
      logError(
        'TeachersPage',
        t('TeachersTab.createError', 'Не вдалося створити викладача'),
        submitError,
      );
      notify(
        getApiErrorMessage(
          submitError,
          t('TeachersTab.createError', 'Не вдалося створити викладача'),
        ),
        'error',
      );
    } finally {
      setCreateLoading(false);
    }
  });

  const openTeacherSchedule = useCallback(
    (teacherId: string, groupId?: string) => {
      navigate(ADMIN_ROUTES.schedule, {
        state: {
          teacherId: Number(teacherId),
          ...(groupId ? { groupId: Number(groupId) } : {}),
        },
      });
    },
    [navigate],
  );

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
    void queryClient.invalidateQueries({ queryKey: [...scheduleKeys.all, 'workload'] });
  }, [queryClient]);

  const isRefreshing = isFetching || workloadFetching;

  return {
    isLoading,
    isRefreshing,
    workloadFetching,
    errorMessage,
    searchQuery,
    setSearchQuery,
    groupFilter,
    setGroupFilter,
    sort,
    setSort,
    stats,
    filteredTeachers,
    expandedTeacherId,
    toggleTeacher,
    openTeacherSchedule,
    refresh,
    createModalOpen,
    openCreateModal,
    closeCreateModal,
    archiveModalOpen,
    openArchiveModal,
    closeArchiveModal,
    archivedGroupsCount: archivedGroups.length,
    submitCreateTeacher,
    createForm,
    createLoading,
  };
}

export type UseTeachersPageReturn = ReturnType<typeof useTeachersPage>;
