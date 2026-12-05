import { useMemo, useState } from 'react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { fetchStudents } from '@/api/students';
import Select from '@/components/ui/Select';
import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import type { GroupWaitlistItem } from '@/types/groupManagement';
import { btnPrimary, btnSecondary, muted } from '@/styles/theme';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';

interface GroupWaitlistSectionProps {
  groupId: number;
  waitlist: GroupWaitlistItem[];
  hasOpenSpots: boolean;
  isFull: boolean;
  mutations: ReturnType<typeof useGroupRosterMutations>;
}

export default function GroupWaitlistSection({
  waitlist,
  hasOpenSpots,
  isFull,
  mutations,
}: GroupWaitlistSectionProps) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [studentId, setStudentId] = useState<number | ''>('');
  const [options, setOptions] = useState<Array<{ id: number; label: string }>>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const waitlistIds = useMemo(() => new Set(waitlist.map((entry) => entry.student.id)), [waitlist]);

  const openAdd = async () => {
    setAdding(true);
    setLoadingOptions(true);
    try {
      const students = await fetchStudents();
      setOptions(
        students
          .filter((student) => !waitlistIds.has(student.id))
          .map((student) => ({
            id: student.id,
            label:
              `${student.first_name ?? ''} ${student.last_name ?? ''}`.trim() ||
              student.name?.trim() ||
              student.email?.trim() ||
              `#${student.id}`,
          })),
      );
    } finally {
      setLoadingOptions(false);
    }
  };

  const addToWaitlist = async () => {
    if (!studentId) return;
    try {
      await mutations.addWaitlist.mutateAsync(Number(studentId));
      toast.success(t('GroupsTab.management.waitlistAdded'));
      setAdding(false);
      setStudentId('');
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.waitlistAddError'));
    }
  };

  const removeFromWaitlist = async (id: number) => {
    try {
      await mutations.removeWaitlist.mutateAsync(id);
      toast.success(t('GroupsTab.management.waitlistRemoved'));
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.waitlistRemoveError'));
    }
  };

  const enrollFromWaitlist = async (id: number) => {
    try {
      await mutations.enrollWaitlist.mutateAsync(id);
      toast.success(t('GroupsTab.management.waitlistEnrolled'));
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.waitlistEnrollError'));
    }
  };

  return (
    <section className='min-w-0 space-y-3 overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3 sm:p-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h4 className='text-sm font-semibold'>{t('GroupsTab.management.waitlistTitle')}</h4>
          <p className={`text-xs ${muted}`}>{t('GroupsTab.management.waitlistHint')}</p>
        </div>
        {isFull ? (
          <button
            type='button'
            className={`${btnSecondary} text-xs`}
            onClick={() => void openAdd()}
          >
            <Plus size={14} />
            {t('GroupsTab.management.addToWaitlist')}
          </button>
        ) : null}
      </div>

      {adding ? (
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
          <Select
            className='min-w-0 flex-1 sm:max-w-xs'
            value={studentId}
            onChange={setStudentId}
            options={options.map((option) => ({ value: option.id, label: option.label }))}
            placeholder={loadingOptions ? t('GroupsTab.form.loading') : t('common.select')}
            disabled={loadingOptions}
            clearable
          />
          <button
            type='button'
            className={`${btnPrimary} text-xs`}
            disabled={!studentId}
            onClick={() => void addToWaitlist()}
          >
            {t('GroupsTab.management.addToWaitlist')}
          </button>
          <button
            type='button'
            className={`${btnSecondary} text-xs`}
            onClick={() => setAdding(false)}
          >
            {t('GroupsTab.form.cancel')}
          </button>
        </div>
      ) : null}

      {waitlist.length === 0 ? (
        <p className={`text-sm ${muted}`}>{t('GroupsTab.management.waitlistEmpty')}</p>
      ) : (
        <ul className='space-y-2'>
          {waitlist.map((entry) => (
            <li
              key={entry.id}
              className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] px-3 py-2'
            >
              <div>
                <p className='text-sm font-medium'>
                  #{entry.position} · {entry.student.name}
                </p>
                <p className={`text-xs ${muted}`}>{entry.student.email ?? '—'}</p>
              </div>
              <div className='flex items-center gap-2'>
                {hasOpenSpots ? (
                  <button
                    type='button'
                    className={`${btnPrimary} text-xs`}
                    onClick={() => void enrollFromWaitlist(entry.student.id)}
                  >
                    <UserPlus size={14} />
                    {t('GroupsTab.management.enrollFromWaitlist')}
                  </button>
                ) : null}
                <button
                  type='button'
                  className={`${btnSecondary} text-xs text-red-600 dark:text-red-300`}
                  onClick={() => void removeFromWaitlist(entry.student.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
