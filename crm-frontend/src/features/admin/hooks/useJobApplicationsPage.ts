import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { approveJobApplication, downloadJobApplicationCv, rejectJobApplication } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { userNotificationKeys } from '@/hooks/queries/useUserNotifications';
import { useJobApplications } from '@/hooks/queries/useJobApplications';
import { useClientPagination } from '@/hooks/useClientPagination';
import { JOB_APPLICATIONS_PAGE_SIZE } from '@/features/admin/config/administrationConfig';
import { formatAdminQueryError } from '@/features/admin/lib/adminQueryError';
import { logError } from '@/errors';
import { notify } from '@/utils/notify';
import type { JobApplication } from '@/types/careers';

type ConfirmAction = { type: 'approve' | 'reject'; application: JobApplication };

export function useJobApplicationsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: applications = [], isLoading, isError, error, isFetching } = useJobApplications();

  const pagination = useClientPagination(
    applications,
    JOB_APPLICATIONS_PAGE_SIZE,
    applications.length,
  );

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.jobApplications() }),
      queryClient.invalidateQueries({ queryKey: adminKeys.jobVacancies() }),
      queryClient.invalidateQueries({ queryKey: adminKeys.users() }),
      queryClient.invalidateQueries({ queryKey: userNotificationKeys.all }),
    ]);
  };

  const confirm = async () => {
    if (!confirmAction) return;

    setActionLoading(true);
    try {
      if (confirmAction.type === 'approve') {
        await approveJobApplication(confirmAction.application.id);
        notify(t('JobApplications.approveSuccess'), 'success');
      } else {
        await rejectJobApplication(confirmAction.application.id);
        notify(t('JobApplications.rejectSuccess'), 'success');
      }
      await invalidateRelated();
      setConfirmAction(null);
    } catch (err: unknown) {
      logError('JobApplications', t('JobApplications.actionFailed'), err);
      notify(formatAdminQueryError(err, t('JobApplications.actionFailed')), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const downloadCv = async (application: JobApplication) => {
    try {
      await downloadJobApplicationCv(application.id, application.cv_original_name);
    } catch (err: unknown) {
      notify(formatAdminQueryError(err, t('JobApplications.cvDownloadFailed')), 'error');
    }
  };

  return {
    applications,
    paginatedApplications: pagination.items,
    applicationPagination: pagination,
    isLoading,
    isFetching,
    isError,
    errorMessage: isError ? formatAdminQueryError(error, t('JobApplications.loadFailed')) : null,
    confirmAction,
    actionLoading,
    openApprove: (application: JobApplication) =>
      setConfirmAction({ type: 'approve', application }),
    openReject: (application: JobApplication) => setConfirmAction({ type: 'reject', application }),
    closeConfirm: () => {
      if (!actionLoading) setConfirmAction(null);
    },
    confirm,
    downloadCv,
  };
}
