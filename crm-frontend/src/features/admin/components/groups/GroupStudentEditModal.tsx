import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import type { GroupRosterStudent } from '@/types/groupManagement';
import Select from '@/components/ui/Select';
import { groupStudentStatusOptions } from '@/features/admin/lib/groupStudentStatusOptions';
import { btnPrimary, btnSecondary, input, label, modalOverlay, modalPanel } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';
import { useAuth } from '@/context/AuthContext';
import { userCanManageSubscriptions } from '@/lib/roleAccess';

interface GroupStudentEditModalProps {
  open: boolean;
  student: GroupRosterStudent | null;
  onClose: () => void;
  mutation: ReturnType<typeof useGroupRosterMutations>['updateStudent'];
}

export default function GroupStudentEditModal({
  open,
  student,
  onClose,
  mutation,
}: GroupStudentEditModalProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canManageSubscriptions = userCanManageSubscriptions(user);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('active');
  const [monthlyFee, setMonthlyFee] = useState('');

  useEffect(() => {
    if (!student) return;
    setName(student.name);
    setEmail(student.email ?? '');
    setPhone(student.phone ?? '');
    setStatus(student.status);
    setMonthlyFee(student.monthly_fee != null ? String(student.monthly_fee) : '');
  }, [student]);

  if (!open || !student) return null;

  const statusOptions = groupStudentStatusOptions(t);

  const submit = async () => {
    try {
      await mutation.mutateAsync({
        studentId: student.id,
        payload: {
          name: name.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          status,
          ...(canManageSubscriptions
            ? { monthly_fee: monthlyFee ? Number(monthlyFee) : null }
            : {}),
        },
      });
      toast.success(t('GroupsTab.management.editSuccess'));
      onClose();
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.editError'));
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
        className={`${modalPanel} w-full max-w-lg`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
      >
        <div className='flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4'>
          <h3 className='text-lg font-bold'>{t('GroupsTab.management.editTitle')}</h3>
          <button type='button' onClick={onClose} aria-label={t('GroupsTab.form.close')}>
            <X size={18} />
          </button>
        </div>

        <div className='space-y-4 px-5 py-5'>
          <div>
            <label className={label}>{t('GroupsTab.management.colName')}</label>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={label}>{t('GroupsTab.management.fieldEmail')}</label>
            <input className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className={label}>{t('GroupsTab.management.fieldPhone')}</label>
            <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Select
            label={t('GroupsTab.management.fieldStatus')}
            value={status}
            onChange={(value) => setStatus(value === '' ? 'active' : value)}
            options={statusOptions}
            clearable={false}
          />
          {canManageSubscriptions ? (
            <div>
              <label className={label}>{t('GroupsTab.management.colFee')}</label>
              <input
                type='number'
                min={0}
                className={input}
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
              />
            </div>
          ) : null}
        </div>

        <div className='flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-5 py-4'>
          <button type='button' className={btnSecondary} onClick={onClose}>
            {t('GroupsTab.form.cancel')}
          </button>
          <button
            type='button'
            className={btnPrimary}
            disabled={mutation.isPending}
            onClick={() => void submit()}
          >
            {mutation.isPending ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('GroupsTab.form.save')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
