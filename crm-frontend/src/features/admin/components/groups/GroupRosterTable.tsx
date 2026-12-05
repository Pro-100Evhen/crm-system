import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import StudentNotesCountBadge from '@/components/students/StudentNotesCountBadge';
import Collapsible from '@/components/ui/Collapsible';
import GroupStudentCabinet from '@/features/admin/components/groups/GroupStudentCabinet';
import {
  formatMoney,
  paymentStatusClassName,
  paymentStatusLabel,
} from '@/features/admin/lib/groupRosterDisplay';
import type { useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { useAuth } from '@/context/AuthContext';
import { studentAdminDisplayName } from '@/features/admin/lib/studentDisplayName';
import { userCanManageSubscriptions } from '@/lib/roleAccess';
import {
  motionChevron,
  motionChevronOpen,
  motionExpanded,
  motionStaggerItem,
  staggerStyle,
} from '@/styles/motion';
import { textSecondary, cardInteractive } from '@/styles/theme';

interface GroupRosterTableProps {
  groupId: number;
  students: GroupRosterStudent[];
  selectedIds: number[];
  expandedStudentId: number | null;
  onToggleSelected: (studentId: number) => void;
  onToggleExpand: (studentId: number) => void;
  onTransfer: (student: GroupRosterStudent) => void;
  onArchive: (student: GroupRosterStudent) => void;
  updateMutation: ReturnType<typeof useGroupRosterMutations>['updateStudent'];
  readOnly?: boolean;
  archiving?: boolean;
  embedded?: boolean;
}

export default function GroupRosterTable({
  groupId,
  students,
  selectedIds,
  expandedStudentId,
  onToggleSelected,
  onToggleExpand,
  onTransfer,
  onArchive,
  updateMutation,
  readOnly = false,
  archiving = false,
  embedded = false,
}: GroupRosterTableProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const showFinance = userCanManageSubscriptions(user);

  if (students.length === 0) {
    return (
      <p className='rounded-lg border border-dashed border-[var(--color-border)] px-4 py-8 text-center text-sm text-[var(--color-text-muted)]'>
        {t('GroupsTab.management.noStudents')}
      </p>
    );
  }

  return (
    <div className='min-w-0 space-y-3'>
      {students.map((student, index) => {
        const expanded = expandedStudentId === student.id;
        const isArchived = student.membership_status === 'archived';
        const displayName = studentAdminDisplayName(student, user);

        return (
          <div key={student.id} className={motionStaggerItem} style={staggerStyle(index)}>
            <article
              className={`min-w-0 overflow-hidden ${cardInteractive} ${expanded ? motionExpanded : ''}`}
            >
              <div className='flex items-start gap-3 p-3 sm:p-4'>
                {!readOnly ? (
                  <input
                    type='checkbox'
                    className='mt-1 shrink-0'
                    checked={selectedIds.includes(student.id)}
                    onChange={() => onToggleSelected(student.id)}
                    disabled={isArchived}
                    aria-label={student.name}
                  />
                ) : null}
                <button
                  type='button'
                  className='min-w-0 flex-1 cursor-pointer text-left'
                  onClick={() => onToggleExpand(student.id)}
                  aria-expanded={expanded}
                >
                  <div className='flex items-start justify-between gap-2'>
                    <div className='min-w-0 flex-1'>
                      <p className='flex flex-wrap items-center gap-2 break-words font-semibold text-blue-600 dark:text-blue-400'>
                        {displayName}
                        <StudentNotesCountBadge count={student.active_notes_count ?? 0} />
                      </p>
                      {student.email ? (
                        <p className={`mt-0.5 break-all text-xs ${textSecondary}`}>
                          {student.email}
                        </p>
                      ) : null}
                      {isArchived ? (
                        <span className='mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase'>
                          {t('GroupsTab.management.statusArchived')}
                        </span>
                      ) : null}
                    </div>
                    <ChevronDown
                      size={18}
                      className={`${motionChevron} shrink-0 text-slate-500 ${expanded ? motionChevronOpen : ''}`}
                    />
                  </div>

                  {!expanded ? (
                    <div className='mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs'>
                      {showFinance ? (
                        <div className='min-w-0'>
                          <p className='text-[10px] font-semibold uppercase text-[var(--color-text-muted)]'>
                            {t('GroupsTab.management.colBalance')}
                          </p>
                          <p className='font-medium tabular-nums'>{formatMoney(student.balance)}</p>
                        </div>
                      ) : null}
                      <div className='min-w-0'>
                        <p className='text-[10px] font-semibold uppercase text-[var(--color-text-muted)]'>
                          {t('GroupsTab.management.colAttendance')}
                        </p>
                        <p className='font-medium tabular-nums'>
                          {student.attendance_rate != null ? `${student.attendance_rate}%` : '—'}
                        </p>
                      </div>
                      {showFinance ? (
                        <>
                          <div className='min-w-0'>
                            <p className='text-[10px] font-semibold uppercase text-[var(--color-text-muted)]'>
                              {t('GroupsTab.management.colPayment')}
                            </p>
                            <span
                              className={`inline-flex max-w-full rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${paymentStatusClassName(student.payment_status)}`}
                            >
                              {paymentStatusLabel(student.payment_status, t)}
                            </span>
                          </div>
                          <div className='min-w-0'>
                            <p className='text-[10px] font-semibold uppercase text-[var(--color-text-muted)]'>
                              {t('GroupsTab.management.colFee')}
                            </p>
                            <p className='font-medium tabular-nums'>
                              {formatMoney(student.monthly_fee)}
                            </p>
                          </div>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              </div>

              <Collapsible open={expanded} lazy>
                <div className='min-w-0 border-t border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-3 sm:p-4'>
                  <GroupStudentCabinet
                    groupId={groupId}
                    student={student}
                    onClose={() => onToggleExpand(student.id)}
                    onTransfer={onTransfer}
                    onArchive={onArchive}
                    mutation={updateMutation}
                    archiving={archiving}
                    readOnly={readOnly}
                    embedded={embedded}
                  />
                </div>
              </Collapsible>
            </article>
          </div>
        );
      })}
    </div>
  );
}
