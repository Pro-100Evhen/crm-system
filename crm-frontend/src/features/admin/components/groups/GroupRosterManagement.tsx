import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import GroupBulkActionsBar from '@/features/admin/components/groups/GroupBulkActionsBar';
import CreateStudentModal from '@/features/admin/components/groups/CreateStudentModal';
import GroupRosterTable from '@/features/admin/components/groups/GroupRosterTable';
import GroupStudentTransferModal from '@/features/admin/components/groups/GroupStudentTransferModal';
import GroupWaitlistSection from '@/features/admin/components/groups/GroupWaitlistSection';
import { useGroupManagement, useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import { userCanManageGroupRoster } from '@/lib/roleAccess';
import { createLogger } from '@/lib/logger';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { btnSecondary, muted } from '@/styles/theme';
import { useAuth } from '@/context/AuthContext';

const rosterLog = createLogger('GroupRoster');

interface GroupRosterManagementProps {
  groupId: number;
  maxStudents?: number;
  enabled?: boolean;
  /** Вкладений контекст (напр. картка групи на сторінці викладачів). */
  embedded?: boolean;
}

export default function GroupRosterManagement({
  groupId,
  maxStudents,
  enabled = true,
  embedded = false,
}: GroupRosterManagementProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canManageRoster = userCanManageGroupRoster(user);
  const { data, isLoading, isError, refetch } = useGroupManagement(groupId, enabled);
  const mutations = useGroupRosterMutations(groupId);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);
  const [transferStudent, setTransferStudent] = useState<GroupRosterStudent | null>(null);
  const [createStudentOpen, setCreateStudentOpen] = useState(false);

  const filteredStudents = useMemo(() => {
    const list = data?.students ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (student) =>
        student.name.toLowerCase().includes(q) ||
        (student.email ?? '').toLowerCase().includes(q) ||
        (student.phone ?? '').toLowerCase().includes(q),
    );
  }, [data?.students, searchQuery]);

  const toggleSelected = (studentId: number) => {
    setSelectedIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === filteredStudents.length) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(filteredStudents.map((student) => student.id));
  };

  const toggleExpand = (studentId: number) => {
    setExpandedStudentId((current) => {
      const next = current === studentId ? null : studentId;
      rosterLog.info('student cabinet toggled', { groupId, studentId, expanded: next !== null });
      return next;
    });
  };

  if (isLoading) {
    return <p className='text-sm text-slate-500'>{t('GroupsTab.management.loading')}</p>;
  }

  if (isError || !data) {
    return (
      <div className='space-y-2'>
        <p className='text-sm text-red-600'>{t('GroupsTab.management.loadError')}</p>
        <button type='button' onClick={() => void refetch()} className={btnSecondary}>
          {t('GroupsTab.refresh')}
        </button>
      </div>
    );
  }

  const summary = data.summary;

  return (
    <div className='min-w-0 space-y-3'>
      {summary.has_open_spots && summary.waitlist_count > 0 ? (
        <div className='rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200'>
          {t('GroupsTab.management.waitlistSpotAvailable', { count: summary.waitlist_count })}
        </div>
      ) : null}

      <div className='flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'>
        <input
          type='search'
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={t('GroupsTab.management.searchStudents')}
          className='w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm sm:max-w-sm'
        />
        <div className='flex flex-wrap items-center gap-2'>
          {canManageRoster ? (
            <button
              type='button'
              className={`${btnSecondary} text-xs`}
              onClick={() => setCreateStudentOpen(true)}
            >
              <Plus size={14} />
              {t('GroupsTab.management.createClient')}
            </button>
          ) : null}
          {selectedIds.length > 0 ? (
            <GroupBulkActionsBar
              groupId={groupId}
              selectedIds={selectedIds}
              mutations={mutations}
              onClear={() => setSelectedIds([])}
            />
          ) : null}
        </div>
      </div>

      {filteredStudents.length > 0 ? (
        <label className='flex items-center gap-2 text-xs text-[var(--color-text-muted)]'>
          <input
            type='checkbox'
            checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length}
            onChange={toggleAll}
          />
          {t('GroupsTab.management.selectAll')}
        </label>
      ) : null}

      <GroupRosterTable
        groupId={groupId}
        students={filteredStudents}
        selectedIds={selectedIds}
        expandedStudentId={expandedStudentId}
        onToggleSelected={toggleSelected}
        onToggleExpand={toggleExpand}
        onTransfer={setTransferStudent}
        onArchive={(student) => {
          void mutations.archiveStudent.mutateAsync(student.id).then(() => {
            if (expandedStudentId === student.id) {
              setExpandedStudentId(null);
            }
          });
        }}
        updateMutation={mutations.updateStudent}
        archiving={mutations.archiveStudent.isPending}
        embedded={embedded}
      />

      {data.archived_students.length > 0 ? (
        <div className='space-y-2'>
          <h4 className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
            {t('GroupsTab.management.archivedStudents', {
              count: data.archived_students.length,
            })}
          </h4>
          <GroupRosterTable
            groupId={groupId}
            students={data.archived_students}
            selectedIds={[]}
            expandedStudentId={expandedStudentId}
            onToggleSelected={() => undefined}
            onToggleExpand={toggleExpand}
            onTransfer={setTransferStudent}
            onArchive={() => undefined}
            updateMutation={mutations.updateStudent}
            readOnly
            embedded={embedded}
          />
        </div>
      ) : null}

      <GroupWaitlistSection
        groupId={groupId}
        waitlist={data.waitlist}
        hasOpenSpots={summary.has_open_spots}
        isFull={!summary.has_open_spots && (maxStudents ?? 0) > 0}
        mutations={mutations}
      />

      <GroupStudentTransferModal
        open={transferStudent != null}
        groupId={groupId}
        student={transferStudent}
        onClose={() => setTransferStudent(null)}
        mutation={mutations.transferStudent}
      />

      <CreateStudentModal
        open={createStudentOpen}
        onClose={() => setCreateStudentOpen(false)}
        onCreated={() => void refetch()}
      />
    </div>
  );
}
