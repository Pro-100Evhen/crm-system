import { Briefcase, Loader2, Pencil, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import { GroupDeleteButton } from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import VacancyDeleteConfirmModal from '@/features/admin/components/vacancies/VacancyDeleteConfirmModal';
import VacancyFormModal from '@/features/admin/components/vacancies/VacancyFormModal';
import type { useVacanciesPage } from '@/features/admin/hooks/useVacanciesPage';
import EmptyState from '@/components/EmptyState';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { btnPrimary, btnSecondary, card, muted, pageSubtitle, pageTitle } from '@/styles/theme';

type VacanciesPanelProps = ReturnType<typeof useVacanciesPage>;

export default function VacanciesPanel({
  vacancies,
  isLoading,
  isFetching,
  isError,
  errorMessage,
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
}: VacanciesPanelProps) {
  const { t } = useTranslation();
  const showSkeleton = isLoading && vacancies.length === 0;

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <h2 className={`flex items-center gap-2 ${pageTitle}`}>
            <Briefcase className='text-blue-600 dark:text-blue-400' />
            {t('Vacancies.title')}
          </h2>
          <p className={pageSubtitle}>{t('Vacancies.subtitle')}</p>
        </div>
        <button type='button' onClick={openCreate} className={`${btnPrimary} text-sm`}>
          <Plus size={16} />
          {t('Vacancies.create')}
        </button>
      </div>

      {isError && errorMessage ? <AdminQueryErrorBanner message={errorMessage} /> : null}

      {showSkeleton ? (
        <SkeletonLayout variant='admin-table' />
      ) : (
        <div className={`${card} overflow-hidden`}>
          {vacancies.length === 0 ? (
            <EmptyState
              title={t('Vacancies.emptyTitle')}
              description={t('Vacancies.emptyDescription')}
            />
          ) : (
            <div className='divide-y divide-[var(--color-border-subtle)]'>
              {vacancies.map((vacancy) => (
                <div
                  key={vacancy.id}
                  className='flex flex-wrap items-center justify-between gap-4 p-5'
                >
                  <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <h3 className='font-semibold text-[var(--color-text-primary)]'>
                        {vacancy.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          vacancy.is_published
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {vacancy.is_published ? t('Vacancies.published') : t('Vacancies.draft')}
                      </span>
                    </div>
                    <p className={`mt-2 line-clamp-2 text-sm whitespace-pre-wrap ${muted}`}>
                      {vacancy.description}
                    </p>
                    <p className={`mt-2 text-xs ${muted}`}>
                      {t('Vacancies.stats', {
                        pending: vacancy.pending_applications_count ?? 0,
                        total: vacancy.applications_count ?? 0,
                      })}
                    </p>
                  </div>
                  <div className='flex shrink-0 items-center gap-2'>
                    <button
                      type='button'
                      onClick={() => openEdit(vacancy)}
                      className={`${btnSecondary} px-3 py-2 text-xs`}
                    >
                      <Pencil size={14} />
                      {t('Vacancies.edit')}
                    </button>
                    <GroupDeleteButton
                      iconOnly
                      disabled={deleting}
                      onClick={() => openDeleteConfirm(vacancy)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          {isFetching && !showSkeleton ? (
            <div
              className={`flex items-center gap-2 border-t border-[var(--color-border-subtle)] px-4 py-3 text-xs ${muted}`}
            >
              <Loader2 size={14} className='animate-spin' />
              {t('common.loading')}
            </div>
          ) : null}
        </div>
      )}

      <VacancyFormModal
        open={isModalOpen}
        editing={editingId !== null}
        form={form}
        saving={saving}
        onClose={closeModal}
        onChange={setForm}
        onSave={() => void save()}
      />

      <VacancyDeleteConfirmModal
        vacancy={deletingVacancy}
        loading={deleting}
        onClose={closeDeleteConfirm}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
