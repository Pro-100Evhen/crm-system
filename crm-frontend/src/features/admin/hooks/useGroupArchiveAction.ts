import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { GroupArchiveConfirmModalProps } from '@/features/admin/components/groups/GroupArchiveConfirmModal';
import type { AdminGroup } from '@/types/admin';
import { getApiErrorMessage } from '@/errors';
import { useArchiveAdminGroup } from '@/hooks/queries/useAdminArchivedGroups';
import { notify } from '@/utils/notify';

export function useGroupArchiveAction() {
  const { t } = useTranslation();
  const archiveMutation = useArchiveAdminGroup();
  const [groupToArchive, setGroupToArchive] = useState<AdminGroup | null>(null);

  const requestArchive = useCallback((group: AdminGroup) => {
    setGroupToArchive(group);
  }, []);

  const cancelArchive = useCallback(() => {
    setGroupToArchive(null);
  }, []);

  const confirmArchive = useCallback(async () => {
    if (!groupToArchive) {
      return;
    }

    try {
      await archiveMutation.mutateAsync(groupToArchive.id);
      notify(t('GroupsTab.archiveGroup.success', { name: groupToArchive.name }), 'success');
      setGroupToArchive(null);
    } catch (archiveError) {
      notify(getApiErrorMessage(archiveError, t('GroupsTab.archiveGroup.error')), 'error');
    }
  }, [archiveMutation, groupToArchive, t]);

  const modalProps: GroupArchiveConfirmModalProps = {
    group: groupToArchive,
    loading: archiveMutation.isPending,
    onClose: cancelArchive,
    onConfirm: () => void confirmArchive(),
  };

  return {
    modalProps,
    requestArchive,
  };
}
