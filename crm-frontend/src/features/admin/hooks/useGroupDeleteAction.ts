import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { GroupDeleteConfirmModalProps } from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import type { AdminGroup } from '@/types/admin';
import { getApiErrorMessage } from '@/errors';
import { useDeleteAdminGroup } from '@/hooks/queries/useAdminArchivedGroups';
import { notify } from '@/utils/notify';

export function useGroupDeleteAction() {
  const { t } = useTranslation();
  const deleteMutation = useDeleteAdminGroup();
  const [groupToDelete, setGroupToDelete] = useState<AdminGroup | null>(null);

  const requestDelete = useCallback((group: AdminGroup) => {
    setGroupToDelete(group);
  }, []);

  const cancelDelete = useCallback(() => {
    setGroupToDelete(null);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!groupToDelete) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(groupToDelete.id);
      notify(t('GroupsTab.deleteGroup.success', { name: groupToDelete.name }), 'success');
      setGroupToDelete(null);
    } catch (deleteError) {
      notify(getApiErrorMessage(deleteError, t('GroupsTab.deleteGroup.error')), 'error');
    }
  }, [deleteMutation, groupToDelete, t]);

  const modalProps: GroupDeleteConfirmModalProps = {
    group: groupToDelete,
    loading: deleteMutation.isPending,
    onClose: cancelDelete,
    onConfirm: () => void confirmDelete(),
  };

  return {
    modalProps,
    requestDelete,
  };
}
