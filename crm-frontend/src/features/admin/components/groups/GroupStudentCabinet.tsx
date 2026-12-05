import { useEffect, useState } from 'react';
import { Archive, ArrowRightLeft, ChevronUp, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import StudentProfileView from '@/features/admin/components/students/StudentProfileView';
import StudentNotesPanel from '@/components/students/StudentNotesPanel';
import Select from '@/components/ui/Select';
import { groupStudentStatusOptions } from '@/features/admin/lib/groupStudentStatusOptions';
import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import { useGroupStudentProfile } from '@/hooks/queries/useGroupManagement';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { btnPrimary, btnSecondary, input, label } from '@/styles/theme';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';
import { useAuth } from '@/context/AuthContext';
import { userCanManageSubscriptions } from '@/lib/roleAccess';

interface GroupStudentCabinetProps {
  groupId: number;
  student: GroupRosterStudent;
  onClose: () => void;
  onTransfer: (student: GroupRosterStudent) => void;
  onArchive: (student: GroupRosterStudent) => void;
  mutation: ReturnType<typeof useGroupRosterMutations>['updateStudent'];
  archiving?: boolean;
  readOnly?: boolean;
  embedded?: boolean;
  hideChrome?: boolean;
  hideNotes?: boolean;
}

export default function GroupStudentCabinet({
  groupId,
  student,
  onClose,
  onTransfer,
  onArchive,
  mutation,
  archiving = false,
  readOnly = false,
  embedded = false,
  hideChrome = false,
  hideNotes = false,
}: GroupStudentCabinetProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canManageSubscriptions = userCanManageSubscriptions(user);
  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useGroupStudentProfile(groupId, student.id, true);

  const isArchived = student.membership_status === 'archived';

  const [name, setName] = useState(student.name);
  const [email, setEmail] = useState(student.email ?? '');
  const [phone, setPhone] = useState(student.phone ?? '');
  const [status, setStatus] = useState(student.status);
  const [monthlyFee, setMonthlyFee] = useState(
    student.monthly_fee != null ? String(student.monthly_fee) : '',
  );

  useEffect(() => {
    setName(student.name);
    setEmail(student.email ?? '');
    setPhone(student.phone ?? '');
    setStatus(student.status);
    setMonthlyFee(student.monthly_fee != null ? String(student.monthly_fee) : '');
  }, [student]);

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
      await refetch();
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.editError'));
    }
  };

  return (
    <div
      className={
        hideChrome
          ? 'relative min-w-0 max-w-full'
          : `relative min-w-0 max-w-full overflow-hidden rounded-xl border border-blue-200/80 border-l-[3px] border-l-blue-500 bg-gradient-to-br from-blue-50/90 via-white to-slate-50/90 p-3 shadow-md ring-1 ring-blue-100/70 dark:border-blue-500/35 dark:border-l-blue-400 dark:from-[#151822] dark:via-[var(--color-surface-muted)] dark:to-[#121218] dark:shadow-[0_10px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(96,165,250,0.08)] dark:ring-blue-400/15 sm:p-5`
      }
    >
      {!hideChrome ? (
        <div className='-mx-3 -mt-3 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-blue-200/70 bg-blue-100/40 px-3 py-3 dark:border-blue-500/25 dark:bg-blue-500/10 sm:-mx-5 sm:-mt-5 sm:px-5'>
          <h4 className='text-sm font-bold text-blue-900 dark:text-blue-100'>
            {t('GroupsTab.management.cabinetTitle')}
          </h4>
          <button
            type='button'
            onClick={onClose}
            className={`${btnSecondary} w-full text-xs sm:w-auto`}
          >
            <ChevronUp size={14} />
            {t('GroupsTab.management.collapseCabinet')}
          </button>
        </div>
      ) : null}

      {!readOnly && !isArchived ? (
        <section className='mb-5 min-w-0 rounded-lg border border-blue-200/60 bg-white/80 p-3 shadow-sm dark:border-[var(--color-border)] dark:bg-[var(--color-surface-elevated)] sm:p-4'>
          <h5 className='mb-4 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
            {t('GroupsTab.management.cabinetSettings')}
          </h5>
          <div className={`grid gap-4 ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
            <div className={embedded ? undefined : 'sm:col-span-2'}>
              <label className={label}>{t('GroupsTab.management.colName')}</label>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className={label}>{t('GroupsTab.management.fieldEmail')}</label>
              <input
                className={input}
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className={label}>{t('GroupsTab.management.fieldPhone')}</label>
              <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <Select
                label={t('GroupsTab.management.fieldStatus')}
                value={status}
                onChange={(value) => setStatus(value === '' ? 'active' : value)}
                options={statusOptions}
                clearable={false}
              />
            </div>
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
          <div className='mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
            <button
              type='button'
              className={`${btnPrimary} w-full sm:w-auto`}
              disabled={mutation.isPending || !name.trim()}
              onClick={() => void submit()}
            >
              {mutation.isPending ? <Loader2 size={16} className='animate-spin' /> : null}
              {t('GroupsTab.form.save')}
            </button>
            <button
              type='button'
              className={`${btnSecondary} w-full sm:w-auto`}
              onClick={() => onTransfer(student)}
            >
              <ArrowRightLeft size={14} />
              {t('GroupsTab.management.transfer')}
            </button>
            <button
              type='button'
              className={`${btnSecondary} w-full text-red-600 sm:w-auto dark:text-red-300`}
              disabled={archiving}
              onClick={() => onArchive(student)}
            >
              <Archive size={14} />
              {t('GroupsTab.management.archive')}
            </button>
          </div>
        </section>
      ) : null}

      {!hideNotes ? (
        <div className='mb-5'>
          <StudentNotesPanel studentId={student.id} readOnly={readOnly || isLoading} compact />
        </div>
      ) : null}

      <StudentProfileView
        data={profile}
        isLoading={isLoading}
        isError={isError}
        compact
        embedded={embedded}
        hideHeader
      />
    </div>
  );
}
