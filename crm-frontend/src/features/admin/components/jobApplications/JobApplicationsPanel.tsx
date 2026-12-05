import { Check, Download, Loader2, UserCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import { formatActivityLogDate } from '@/features/admin/lib/activityLogFormatters';
import type { useJobApplicationsPage } from '@/features/admin/hooks/useJobApplicationsPage';
import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import {
  btnPrimary,
  btnSecondary,
  card,
  label,
  muted,
  pageSubtitle,
  pageTitle,
} from '@/styles/theme';

type JobApplicationsPanelProps = ReturnType<typeof useJobApplicationsPage>;

export default function JobApplicationsPanel({
  paginatedApplications,
  applicationPagination,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  confirmAction,
  actionLoading,
  openApprove,
  openReject,
  closeConfirm,
  confirm,
  downloadCv,
}: JobApplicationsPanelProps) {
  const { t } = useTranslation();
  const showSkeleton = isLoading && applicationPagination.total === 0;

  return (
    <div className='min-w-0 space-y-6'>
      <div>
        <h2 className={`flex items-center gap-2 ${pageTitle}`}>
          <UserCheck className='text-blue-600 dark:text-blue-400' />
          {t('JobApplications.title')}
        </h2>
        <p className={pageSubtitle}>{t('JobApplications.subtitle')}</p>
      </div>

      {isError && errorMessage ? <AdminQueryErrorBanner message={errorMessage} /> : null}

      {showSkeleton ? (
        <SkeletonLayout variant='admin-table' />
      ) : (
        <div className={`${card} min-w-0 overflow-hidden`}>
          {applicationPagination.total === 0 ? (
            <EmptyState
              title={t('JobApplications.emptyTitle')}
              description={t('JobApplications.emptyDescription')}
            />
          ) : (
            <>
              <div className='divide-y divide-[var(--color-border-subtle)]'>
                {paginatedApplications.map((application) => (
                  <article key={application.id} className='p-4 sm:p-5'>
                    <div className='flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between'>
                      <div className='min-w-0 flex-1 space-y-3'>
                        <div className='flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between'>
                          <div className='min-w-0'>
                            <h3 className='font-semibold text-[var(--color-text-primary)]'>
                              {application.name}
                            </h3>
                            <p className={`mt-0.5 break-all text-sm ${muted}`}>
                              {application.email}
                            </p>
                            {application.phone ? (
                              <p className={`mt-0.5 text-xs ${muted}`}>{application.phone}</p>
                            ) : null}
                          </div>
                          <span className='inline-flex w-fit shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'>
                            {application.vacancy?.title ?? '—'}
                          </span>
                        </div>

                        <div className='min-w-0'>
                          <p className={`${label} mb-1 text-[var(--color-text-muted)]`}>
                            {t('JobApplications.coverLetter')}
                          </p>
                          <p className='text-sm break-words whitespace-pre-wrap text-[var(--color-text-secondary)]'>
                            {application.cover_letter}
                          </p>
                        </div>

                        <p className={`text-xs ${muted}`}>
                          {t('JobApplications.submittedAt')}:{' '}
                          {formatActivityLogDate(application.created_at)}
                        </p>
                      </div>

                      <div className='grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3 xl:w-56 xl:grid-cols-1 2xl:w-auto 2xl:grid-cols-3'>
                        <button
                          type='button'
                          onClick={() => void downloadCv(application)}
                          className={`${btnSecondary} w-full justify-center px-3 py-2 text-xs`}
                        >
                          <Download size={14} />
                          CV
                        </button>
                        <button
                          type='button'
                          onClick={() => openApprove(application)}
                          disabled={isFetching || actionLoading}
                          className={`${btnPrimary} w-full justify-center px-3 py-2 text-xs`}
                        >
                          <Check size={14} />
                          {t('JobApplications.approve')}
                        </button>
                        <button
                          type='button'
                          onClick={() => openReject(application)}
                          disabled={isFetching || actionLoading}
                          className={`${btnSecondary} w-full justify-center px-3 py-2 text-xs text-red-600`}
                        >
                          <X size={14} />
                          {t('JobApplications.reject')}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination
                page={applicationPagination.page}
                lastPage={applicationPagination.lastPage}
                total={applicationPagination.total}
                onPageChange={applicationPagination.setPage}
                totalLabel={t('JobApplications.paginationTotal')}
                rangeLabel={t('common.paginationRange', {
                  from: applicationPagination.from,
                  to: applicationPagination.to,
                  total: applicationPagination.total,
                })}
                showWhenSinglePage={applicationPagination.total > 0}
              />
            </>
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

      {confirmAction ? (
        <SettingsConfirmationModal
          isOpen
          onClose={closeConfirm}
          onConfirm={() => void confirm()}
          title={
            confirmAction.type === 'approve'
              ? t('JobApplications.confirmApproveTitle')
              : t('JobApplications.confirmRejectTitle')
          }
          message={
            confirmAction.type === 'approve'
              ? t('JobApplications.confirmApproveMessage', { name: confirmAction.application.name })
              : t('JobApplications.confirmRejectMessage', { name: confirmAction.application.name })
          }
        />
      ) : null}
    </div>
  );
}
