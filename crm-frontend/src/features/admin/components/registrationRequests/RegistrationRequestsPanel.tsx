import { Check, Loader2, UserCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import { formatActivityLogDate } from '@/features/admin/lib/activityLogFormatters';
import type { useRegistrationRequestsPage } from '@/features/admin/hooks/useRegistrationRequestsPage';
import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { btnPrimary, btnSecondary, card, muted, pageSubtitle, pageTitle } from '@/styles/theme';

type RegistrationRequestsPanelProps = ReturnType<typeof useRegistrationRequestsPage>;

export default function RegistrationRequestsPanel({
  requests,
  paginatedRequests,
  requestPagination,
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
}: RegistrationRequestsPanelProps) {
  const { t } = useTranslation();

  const showSkeleton = isLoading && requests.length === 0;

  return (
    <div className='space-y-6'>
      <div>
        <h2 className={`flex items-center gap-2 ${pageTitle}`}>
          <UserCheck className='text-blue-600 dark:text-blue-400' />
          {t('RegistrationRequests.title')}
        </h2>
        <p className={pageSubtitle}>{t('RegistrationRequests.subtitle')}</p>
      </div>

      {isError && errorMessage ? <AdminQueryErrorBanner message={errorMessage} /> : null}

      {showSkeleton ? (
        <SkeletonLayout variant='admin-table' />
      ) : (
        <div className={`${card} overflow-hidden`}>
          {requests.length === 0 ? (
            <EmptyState
              title={t('RegistrationRequests.emptyTitle')}
              description={t('RegistrationRequests.emptyDescription')}
            />
          ) : (
            <>
              <div className='overflow-x-auto'>
                <table className='min-w-full text-sm'>
                  <thead className='border-b border-slate-100 bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-[var(--color-border-subtle)] dark:bg-[var(--color-surface-muted)]'>
                    <tr>
                      <th className='px-4 py-3 font-semibold'>{t('RegistrationRequests.name')}</th>
                      <th className='px-4 py-3 font-semibold'>{t('RegistrationRequests.role')}</th>
                      <th className='px-4 py-3 font-semibold'>{t('RegistrationRequests.email')}</th>
                      <th className='px-4 py-3 font-semibold'>{t('RegistrationRequests.phone')}</th>
                      <th className='px-4 py-3 font-semibold'>
                        {t('RegistrationRequests.details')}
                      </th>
                      <th className='px-4 py-3 font-semibold'>
                        {t('RegistrationRequests.submittedAt')}
                      </th>
                      <th className='px-4 py-3 font-semibold text-right'>
                        {t('RegistrationRequests.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRequests.map((request) => (
                      <tr
                        key={request.id}
                        className='border-b border-slate-100 last:border-b-0 align-top'
                      >
                        <td className='px-4 py-4 font-medium text-slate-900'>
                          {request.admin_display_name ?? request.name}
                        </td>
                        <td className='px-4 py-4'>
                          <span className='inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]'>
                            {t(`RegistrationRequests.roles.${request.role}`, {
                              defaultValue: request.role,
                            })}
                          </span>
                        </td>
                        <td className='px-4 py-4 text-slate-600'>{request.email}</td>
                        <td className='px-4 py-4 text-slate-600'>{request.phone || '—'}</td>
                        <td className='px-4 py-4 max-w-md whitespace-pre-wrap text-slate-600'>
                          {request.role === 'student' ? (
                            <div className='space-y-2 text-xs'>
                              {request.referral_manager ? (
                                <p>
                                  {t('RegistrationRequests.referralManager')}:{' '}
                                  {request.referral_manager.name} [
                                  {request.referral_manager.abbreviation}]
                                </p>
                              ) : null}
                              {(request.parent_contacts ?? []).length > 0 ? (
                                <ul className='space-y-1'>
                                  {(request.parent_contacts ?? []).map((contact, index) => (
                                    <li key={`${contact.full_name}-${index}`}>
                                      {contact.full_name} ({contact.relationship}) — {contact.phone}
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                              {!request.referral_manager &&
                              (request.parent_contacts ?? []).length === 0
                                ? '—'
                                : null}
                            </div>
                          ) : (
                            request.registration_comment || '—'
                          )}
                        </td>
                        <td className={`px-4 py-4 whitespace-nowrap ${muted}`}>
                          {formatActivityLogDate(request.created_at)}
                        </td>
                        <td className='px-4 py-4'>
                          <div className='flex justify-end gap-2'>
                            <button
                              type='button'
                              onClick={() => openApprove(request)}
                              disabled={isFetching || actionLoading}
                              className={`${btnPrimary} px-3 py-2 text-xs`}
                            >
                              <Check size={14} />
                              {t('RegistrationRequests.approve')}
                            </button>
                            <button
                              type='button'
                              onClick={() => openReject(request)}
                              disabled={isFetching || actionLoading}
                              className={`${btnSecondary} px-3 py-2 text-xs text-red-600`}
                            >
                              <X size={14} />
                              {t('RegistrationRequests.reject')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={requestPagination.page}
                lastPage={requestPagination.lastPage}
                total={requestPagination.total}
                onPageChange={requestPagination.setPage}
                totalLabel={t('RegistrationRequests.paginationTotal')}
                rangeLabel={t('common.paginationRange', {
                  from: requestPagination.from,
                  to: requestPagination.to,
                  total: requestPagination.total,
                })}
                showWhenSinglePage={requestPagination.total > 0}
              />
            </>
          )}

          {isFetching && !showSkeleton ? (
            <div
              className={`flex items-center gap-2 border-t border-slate-100 px-4 py-3 text-xs ${muted}`}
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
          onConfirm={() => {
            void confirm();
          }}
          title={
            confirmAction.type === 'approve'
              ? t('RegistrationRequests.confirmApproveTitle')
              : t('RegistrationRequests.confirmRejectTitle')
          }
          message={
            confirmAction.type === 'approve'
              ? t('RegistrationRequests.confirmApproveMessage', {
                  name: confirmAction.request.name,
                  role: t(`RegistrationRequests.roles.${confirmAction.request.role}`, {
                    defaultValue: confirmAction.request.role,
                  }),
                })
              : t('RegistrationRequests.confirmRejectMessage', {
                  name: confirmAction.request.name,
                  role: t(`RegistrationRequests.roles.${confirmAction.request.role}`, {
                    defaultValue: confirmAction.request.role,
                  }),
                })
          }
        />
      ) : null}
    </div>
  );
}
