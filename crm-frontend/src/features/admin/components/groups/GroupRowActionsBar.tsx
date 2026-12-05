import { CalendarDays, Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { GroupArchiveButton } from '@/features/admin/components/groups/GroupArchiveConfirmModal';
import { GroupDeleteButton } from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import type { AdminGroup } from '@/types/admin';
import { btnSecondary } from '@/styles/theme';

interface GroupRowActionsBarProps {
  group: AdminGroup;
  rowActions: GroupRowActions;
  compact?: boolean;
}

export default function GroupRowActionsBar({
  group,
  rowActions,
  compact = false,
}: GroupRowActionsBarProps) {
  const { onPlanLessons, onEdit, onArchive, onDelete, actionsDisabled } = rowActions;
  const { t } = useTranslation();
  const canOpenSchedule = group.status === 'active';

  return (
    <div
      className={
        compact
          ? 'grid grid-cols-2 gap-2 [&>button]:w-full [&>button]:justify-center sm:flex sm:flex-wrap sm:[&>button]:w-auto'
          : 'flex flex-wrap items-center justify-end gap-2'
      }
    >
      <button type='button' onClick={() => onEdit(group)} className={`${btnSecondary} text-[10px]`}>
        <Pencil size={14} />
        {t('GroupsTab.editGroup.action')}
      </button>
      <button
        type='button'
        onClick={() => onPlanLessons(group)}
        className={`${btnSecondary} text-[10px] disabled:cursor-not-allowed disabled:opacity-50`}
        disabled={!canOpenSchedule}
        title={canOpenSchedule ? undefined : t('GroupsTab.scheduleDisabledHint')}
      >
        <CalendarDays size={14} />
        {t('GroupsTab.openSchedule')}
      </button>
      <GroupArchiveButton onClick={() => onArchive(group)} disabled={actionsDisabled} />
      <GroupDeleteButton onClick={() => onDelete(group)} disabled={actionsDisabled} />
    </div>
  );
}
