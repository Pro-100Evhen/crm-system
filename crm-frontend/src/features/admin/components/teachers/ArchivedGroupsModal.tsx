import { uk } from 'date-fns/locale';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import EmptyState from '@/components/EmptyState';
import ArchivedGroupCard from '@/features/admin/components/groups/ArchivedGroupCard';
import GroupDeleteConfirmModal from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import { useGroupDeleteAction } from '@/features/admin/hooks/useGroupDeleteAction';
import {
  useAdminArchivedGroups,
  useRestoreArchivedGroup,
} from '@/hooks/queries/useAdminArchivedGroups';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { getModalRoot } from '@/utils/modalRoot';
import { SkeletonWidgetList } from '@/components/ui/Skeleton';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

interface ArchivedGroupsModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ArchivedGroupsModal({ open, onClose }: ArchivedGroupsModalProps) {
  const { t, i18n } = useTranslation();
  const { data: groups = [], isLoading, isError, error } = useAdminArchivedGroups(open);
  const restoreMutation = useRestoreArchivedGroup();
  const deleteAction = useGroupDeleteAction();

  if (!open) {
    return null;
  }

  const locale = i18n.language.startsWith('en') ? undefined : uk;
  const actionsDisabled = restoreMutation.isPending || Boolean(deleteAction.modalProps.loading);

  const handleRestore = async (groupId: number, groupName: string) => {
    try {
      await restoreMutation.mutateAsync(groupId);
      notify(t('TeachersTab.archive.restoreSuccess', { name: groupName }), 'success');
    } catch (restoreError) {
      notify(getApiErrorMessage(restoreError, t('TeachersTab.archive.restoreError')), 'error');
    }
  };

  return createPortal(
    <>
      <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
        <button
          type='button'
          className={modalOverlay}
          aria-label={t('TeachersTab.modal.close')}
          onClick={onClose}
        />
        <div className={`${modalPanel} max-h-[85vh] max-w-3xl`} role='dialog' aria-modal='true'>
          <div className={`${modalHeader} items-start`}>
            <div>
              <h3 className={`text-lg font-bold ${textPrimary}`}>
                {t('TeachersTab.archive.title')}
              </h3>
              <p className={`mt-1 text-sm ${muted}`}>{t('TeachersTab.archive.subtitle')}</p>
            </div>
            <button
              type='button'
              onClick={onClose}
              className={`rounded-lg p-2 ${muted} transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
              aria-label={t('TeachersTab.modal.close')}
            >
              <X size={18} />
            </button>
          </div>

          <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4'>
            {isLoading ? (
              <SkeletonWidgetList rows={5} />
            ) : isError ? (
              <p className='rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'>
                {getApiErrorMessage(error, t('TeachersTab.archive.loadError'))}
              </p>
            ) : groups.length === 0 ? (
              <EmptyState
                title={t('TeachersTab.archive.emptyTitle')}
                description={t('TeachersTab.archive.emptyDescription')}
              />
            ) : (
              <div className='space-y-3'>
                {groups.map((group) => (
                  <ArchivedGroupCard
                    key={group.id}
                    group={group}
                    locale={locale}
                    onRestore={(groupId, groupName) => void handleRestore(groupId, groupName)}
                    onDelete={deleteAction.requestDelete}
                    restoreDisabled={actionsDisabled}
                    deleteDisabled={actionsDisabled}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <GroupDeleteConfirmModal {...deleteAction.modalProps} />
    </>,
    getModalRoot(),
  );
}
