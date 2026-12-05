import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { fetchAdminGroups } from '@/api/admin';
import Select from '@/components/ui/Select';
import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { btnPrimary, btnSecondary, modalOverlay, modalPanel } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';

interface GroupStudentTransferModalProps {
  open: boolean;
  groupId: number;
  student: GroupRosterStudent | null;
  onClose: () => void;
  mutation: ReturnType<typeof useGroupRosterMutations>['transferStudent'];
}

export default function GroupStudentTransferModal({
  open,
  groupId,
  student,
  onClose,
  mutation,
}: GroupStudentTransferModalProps) {
  const { t } = useTranslation();
  const [toGroupId, setToGroupId] = useState<number | ''>('');
  const [groups, setGroups] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(false);

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      setToGroupId('');
      return;
    }
    setLoading(true);
    void fetchAdminGroups(false)
      .then((list) =>
        setGroups(
          list.filter((group) => group.id !== groupId).map((g) => ({ id: g.id, name: g.name })),
        ),
      )
      .finally(() => setLoading(false));
  }, [open, groupId]);

  if (!open || !student) return null;

  const submit = async () => {
    try {
      await mutation.mutateAsync({
        studentId: student.id,
        toGroupId: Number(toGroupId),
      });
      toast.success(t('GroupsTab.management.transferSuccess'));
      onClose();
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.transferError'));
    }
  };

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('GroupsTab.form.close')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} w-full max-w-md`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
      >
        <div className='flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4'>
          <h3 className='text-lg font-bold'>{t('GroupsTab.management.transferTitle')}</h3>
          <button type='button' onClick={onClose} aria-label={t('GroupsTab.form.close')}>
            <X size={18} />
          </button>
        </div>

        <div className='space-y-4 px-5 py-5'>
          <p className='text-sm text-[var(--color-text-secondary)]'>
            {t('GroupsTab.management.transferHint', { name: student.name })}
          </p>
          <Select
            label={t('GroupsTab.management.selectTargetGroup')}
            value={toGroupId}
            onChange={setToGroupId}
            options={groups.map((group) => ({ value: group.id, label: group.name }))}
            placeholder={
              loading ? t('GroupsTab.form.loading') : t('GroupsTab.management.selectTargetGroup')
            }
            disabled={loading}
            clearable
          />
        </div>

        <div className='flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-5 py-4'>
          <button type='button' className={btnSecondary} onClick={onClose}>
            {t('GroupsTab.form.cancel')}
          </button>
          <button
            type='button'
            className={btnPrimary}
            disabled={!toGroupId || mutation.isPending}
            onClick={() => void submit()}
          >
            {mutation.isPending ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('GroupsTab.management.transfer')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
