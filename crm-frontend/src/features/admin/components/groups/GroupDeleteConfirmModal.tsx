import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import type { AdminGroup } from '@/types/admin';
import { btnSecondary } from '@/styles/theme';

export interface GroupDeleteConfirmModalProps {
  group: AdminGroup | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function GroupDeleteConfirmModal(props: GroupDeleteConfirmModalProps) {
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
      title={t('GroupsTab.deleteGroup.title')}
      message={
        <>
          {t('GroupsTab.deleteGroup.message', { name: group.name })}
          <p className='mt-2 text-xs text-slate-400'>{t('GroupsTab.deleteGroup.hint')}</p>
        </>
      }
    />
  );
}

export function GroupDeleteButton({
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
      title={t('GroupsTab.deleteGroup.action')}
      className={
        iconOnly
          ? `${btnSecondary} text-xs text-red-600 hover:border-red-200 hover:bg-red-50 dark:text-red-400 dark:hover:border-red-800/60 dark:hover:bg-red-950/40 disabled:opacity-50`
          : 'inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[10px] font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50 dark:border-red-400/35 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-600 dark:hover:text-white'
      }
    >
      <Trash2 size={14} />
      {iconOnly ? null : t('GroupsTab.deleteGroup.action')}
    </button>
  );
}
