import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { approveRegistrationRequest, rejectRegistrationRequest } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { userNotificationKeys } from '@/hooks/queries/useUserNotifications';
import { useRegistrationRequests } from '@/hooks/queries/useRegistrationRequests';
import { useClientPagination } from '@/hooks/useClientPagination';
import { REGISTRATION_REQUESTS_PAGE_SIZE } from '@/features/admin/config/administrationConfig';
import { formatAdminQueryError } from '@/features/admin/lib/adminQueryError';
import { logError } from '@/errors';
import { notify } from '@/utils/notify';
import type { RegistrationRequest } from '@/types/registrationRequest';

type ConfirmAction = {
  type: 'approve' | 'reject';
  request: RegistrationRequest;
};

export function useRegistrationRequestsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const {
    data: requests = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRegistrationRequests();

  const requestPagination = useClientPagination(
    requests,
    REGISTRATION_REQUESTS_PAGE_SIZE,
    requests.length,
  );

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.registrationRequests() }),
      queryClient.invalidateQueries({ queryKey: userNotificationKeys.all }),
      queryClient.invalidateQueries({ queryKey: adminKeys.users() }),
    ]);
  };

  const closeConfirm = () => {
    if (!actionLoading) {
      setConfirmAction(null);
    }
  };

  const confirm = async () => {
    if (!confirmAction) {
      return;
    }

    setActionLoading(true);
    try {
      if (confirmAction.type === 'approve') {
        await approveRegistrationRequest(confirmAction.request.id);
        notify(t('RegistrationRequests.approveSuccess'), 'success');
      } else {
        await rejectRegistrationRequest(confirmAction.request.id);
        notify(t('RegistrationRequests.rejectSuccess'), 'success');
      }

      await invalidateRelated();
      setConfirmAction(null);
    } catch (err: unknown) {
      logError('RegistrationRequests', t('RegistrationRequests.actionFailed'), err);
      notify(formatAdminQueryError(err, t('RegistrationRequests.actionFailed')), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return {
    requests,
    paginatedRequests: requestPagination.items,
    requestPagination,
    isLoading,
    isFetching,
    isError,
    errorMessage: isError
      ? formatAdminQueryError(error, t('RegistrationRequests.loadFailed'))
      : null,
    refetch,
    confirmAction,
    actionLoading,
    openApprove: (request: RegistrationRequest) => setConfirmAction({ type: 'approve', request }),
    openReject: (request: RegistrationRequest) => setConfirmAction({ type: 'reject', request }),
    closeConfirm,
    confirm,
  };
}
