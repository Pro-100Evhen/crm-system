import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { createAdminVacancy, deleteAdminVacancy, updateAdminVacancy } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { useAdminVacancies } from '@/hooks/queries/useJobApplications';
import { formatAdminQueryError } from '@/features/admin/lib/adminQueryError';
import { logError } from '@/errors';
import { notify } from '@/utils/notify';
import type { JobVacancy, JobVacancyFormPayload } from '@/types/careers';

const emptyForm: JobVacancyFormPayload = {
  title: '',
  description: '',
  requirements: '',
  is_published: false,
};

export function useVacanciesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: vacancies = [], isLoading, isError, error, isFetching } = useAdminVacancies();

  const [form, setForm] = useState<JobVacancyFormPayload>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deletingVacancy, setDeletingVacancy] = useState<JobVacancy | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEdit = (vacancy: JobVacancy) => {
    setEditingId(vacancy.id);
    setForm({
      title: vacancy.title,
      description: vacancy.description,
      requirements: vacancy.requirements ?? '',
      is_published: vacancy.is_published ?? false,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (!saving) setIsModalOpen(false);
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: adminKeys.jobVacancies() });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        requirements: form.requirements?.trim() || null,
      };
      if (editingId) {
        await updateAdminVacancy(editingId, payload);
        notify(t('Vacancies.updateSuccess'), 'success');
      } else {
        await createAdminVacancy(payload);
        notify(t('Vacancies.createSuccess'), 'success');
      }
      await refresh();
      setIsModalOpen(false);
    } catch (err: unknown) {
      logError('Vacancies', t('Vacancies.saveFailed'), err);
      notify(formatAdminQueryError(err, t('Vacancies.saveFailed')), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    setDeleting(true);
    try {
      await deleteAdminVacancy(id);
      notify(t('Vacancies.deleteSuccess'), 'success');
      setDeletingVacancy(null);
      await refresh();
    } catch (err: unknown) {
      notify(formatAdminQueryError(err, t('Vacancies.deleteFailed')), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openDeleteConfirm = (vacancy: JobVacancy) => {
    setDeletingVacancy(vacancy);
  };

  const closeDeleteConfirm = () => {
    if (!deleting) {
      setDeletingVacancy(null);
    }
  };

  const confirmDelete = () => {
    if (!deletingVacancy || deleting) {
      return;
    }

    void remove(deletingVacancy.id);
  };

  return {
    vacancies,
    isLoading,
    isFetching,
    isError,
    errorMessage: isError ? formatAdminQueryError(error, t('Vacancies.loadFailed')) : null,
    form,
    setForm,
    editingId,
    isModalOpen,
    saving,
    openCreate,
    openEdit,
    closeModal,
    save,
    deletingVacancy,
    deleting,
    openDeleteConfirm,
    closeDeleteConfirm,
    confirmDelete,
  };
}
