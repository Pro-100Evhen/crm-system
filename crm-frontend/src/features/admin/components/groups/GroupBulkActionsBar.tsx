import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { fetchAdminGroups } from '@/api/admin';
import DropdownSelect from '@/components/ui/DropdownSelect';
import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import { useAuth } from '@/context/AuthContext';
import { userCanManageSubscriptions } from '@/lib/roleAccess';
import { btnPrimary, btnSecondary } from '@/styles/theme';

interface GroupBulkActionsBarProps {
  groupId: number;
  selectedIds: number[];
  mutations: ReturnType<typeof useGroupRosterMutations>;
  onClear: () => void;
}

export default function GroupBulkActionsBar({
  groupId,
  selectedIds,
  mutations,
  onClear,
}: GroupBulkActionsBarProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canManageSubscriptions = userCanManageSubscriptions(user);
  const [mode, setMode] = useState<'transfer' | 'fee' | null>(null);
  const [toGroupId, setToGroupId] = useState<number | ''>('');
  const [monthlyFee, setMonthlyFee] = useState('');
  const [groups, setGroups] = useState<Array<{ id: number; name: string }>>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const openTransfer = async () => {
    setMode('transfer');
    setLoadingGroups(true);
    try {
      const list = await fetchAdminGroups(false);
      setGroups(
        list.filter((group) => group.id !== groupId).map((g) => ({ id: g.id, name: g.name })),
      );
    } finally {
      setLoadingGroups(false);
    }
  };

  const submit = async () => {
    if (mode === 'transfer') {
      await mutations.bulkAction.mutateAsync({
        action: 'transfer',
        student_ids: selectedIds,
        to_group_id: Number(toGroupId),
      });
    } else if (mode === 'fee') {
      await mutations.bulkAction.mutateAsync({
        action: 'update_monthly_fee',
        student_ids: selectedIds,
        monthly_fee: Number(monthlyFee),
      });
    }
    setMode(null);
    onClear();
  };

  const pending = mutations.bulkAction.isPending;

  return (
    <div className='flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 dark:border-blue-400/30 dark:bg-blue-500/10'>
      <span className='text-xs font-semibold text-blue-700 dark:text-blue-200'>
        {t('GroupsTab.management.selectedCount', { count: selectedIds.length })}
      </span>
      {mode === null ? (
        <>
          <button
            type='button'
            className={`${btnSecondary} text-xs`}
            onClick={() => void openTransfer()}
          >
            {t('GroupsTab.management.bulkTransfer')}
          </button>
          {canManageSubscriptions ? (
            <button
              type='button'
              className={`${btnSecondary} text-xs`}
              onClick={() => setMode('fee')}
            >
              {t('GroupsTab.management.bulkFee')}
            </button>
          ) : null}
          <button type='button' className={`${btnSecondary} text-xs`} onClick={onClear}>
            {t('GroupsTab.management.clearSelection')}
          </button>
        </>
      ) : (
        <div className='flex flex-wrap items-center gap-2'>
          {mode === 'transfer' ? (
            <DropdownSelect
              value={toGroupId}
              onChange={setToGroupId}
              options={groups.map((group) => ({ value: group.id, label: group.name }))}
              placeholder={t('GroupsTab.management.selectTargetGroup')}
              disabled={loadingGroups}
              clearable
              fullWidth={false}
              triggerClassName='min-w-[10rem] py-1.5 text-xs'
            />
          ) : (
            <input
              type='number'
              min={0}
              value={monthlyFee}
              onChange={(event) => setMonthlyFee(event.target.value)}
              placeholder={t('GroupsTab.management.monthlyFeePlaceholder')}
              className='w-36 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 py-1.5 text-xs'
            />
          )}
          <button
            type='button'
            className={`${btnPrimary} text-xs`}
            disabled={pending || (mode === 'transfer' ? !toGroupId : !monthlyFee)}
            onClick={() => void submit()}
          >
            {t('GroupsTab.management.applyBulk')}
          </button>
          <button type='button' className={`${btnSecondary} text-xs`} onClick={() => setMode(null)}>
            {t('GroupsTab.form.cancel')}
          </button>
        </div>
      )}
    </div>
  );
}
