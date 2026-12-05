import { Archive } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import type { AdminGroup } from '@/types/admin';
import { btnSecondary } from '@/styles/theme';

export interface GroupArchiveConfirmModalProps {
  group: AdminGroup | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function GroupArchiveConfirmModal(props: GroupArchiveConfirmModalProps) {
  const { group, loading = false, onClose, onConfirm } = props;
  const { t } = useTranslation();

  if (!group) {
    return null;
  }

  return (
    <SettingsConfirmationModal
      isOpen
      onClose={onClose}
      onConfirm={() => {
        if (!loading) {
          onConfirm();
        }
      }}
      title={t('GroupsTab.archiveGroup.title')}
      message={
        <>
          {t('GroupsTab.archiveGroup.message', { name: group.name })}
          <p className='mt-2 text-xs text-slate-400'>{t('GroupsTab.archiveGroup.hint')}</p>
        </>
      }
    />
  );
}

export function GroupArchiveButton({
  onClick,
  disabled,
  iconOnly = false,
}: {
  onClick: () => void;
  disabled?: boolean;
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <button
      type='button'
      onClick={onClick}
      disabled={disabled}
      title={t('GroupsTab.archiveGroup.action')}
      className={
        iconOnly
          ? `${btnSecondary} text-xs hover:border-amber-300 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:border-amber-400/40 dark:hover:bg-amber-400/15 dark:hover:text-amber-300`
          : `${btnSecondary} inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] hover:border-amber-300 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:border-amber-400/40 dark:hover:bg-amber-400/15 dark:hover:text-amber-300`
      }
    >
      <Archive size={14} />
      {iconOnly ? null : t('GroupsTab.archiveGroup.action')}
    </button>
  );
}
