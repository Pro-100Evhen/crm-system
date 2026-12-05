import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import GroupStudentCabinet from '@/features/admin/components/groups/GroupStudentCabinet';
import GroupStudentTransferModal from '@/features/admin/components/groups/GroupStudentTransferModal';
import StudentNotesPanel from '@/components/students/StudentNotesPanel';
import { studentProfilePath } from '@/features/admin/lib/adminStudentRoutes';
import {
  useGroupManagement,
  useGroupRosterMutations,
  useGroupStudentProfile,
} from '@/hooks/queries/useGroupManagement';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { btnSecondary, modalOverlay, muted, textPrimary } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface AdminStudentCabinetModalProps {
  open: boolean;
  groupId: number;
  studentId: number;
  studentName?: string;
  onClose: () => void;
}

export default function AdminStudentCabinetModal({
  open,
  groupId,
  studentId,
  studentName,
  onClose,
}: AdminStudentCabinetModalProps) {
  const { t } = useTranslation();
  const [transferStudent, setTransferStudent] = useState<GroupRosterStudent | null>(null);

  useModalBodyScrollbarCompensation(open);

  const { data: profile, isLoading } = useGroupStudentProfile(groupId, studentId, open);
  const { data: groupManagement } = useGroupManagement(groupId, open);
  const mutations = useGroupRosterMutations(groupId);

  const rosterStudent = useMemo(() => {
    if (profile?.student) {
      return profile.student;
    }
    if (!groupManagement) {
      return null;
    }
    const all = [...groupManagement.students, ...groupManagement.archived_students];
    return all.find((student) => student.id === studentId) ?? null;
  }, [profile?.student, groupManagement, studentId]);

  const isArchived = rosterStudent?.membership_status === 'archived';

  if (!open) {
    return null;
  }

  const fullPagePath = studentProfilePath(groupId, studentId);
  const title = rosterStudent?.name ?? studentName ?? `#${studentId}`;

  return createPortal(
    <div className='fixed inset-0 z-[130] flex flex-col sm:items-center sm:justify-center sm:p-4 md:p-6'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='admin-student-cabinet-title'
        className='relative z-10 flex h-[100dvh] w-full max-h-[100dvh] flex-col overflow-hidden border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl sm:h-auto sm:max-h-[min(92dvh,900px)] sm:max-w-4xl sm:rounded-xl sm:border'
        onClick={(event) => event.stopPropagation()}
      >
        <div className='flex shrink-0 flex-col gap-3 border-b border-[var(--color-border-subtle)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
          <div className='min-w-0 pr-8 sm:pr-0'>
            <h2
              id='admin-student-cabinet-title'
              className={`truncate text-base font-bold sm:text-lg ${textPrimary}`}
            >
              {title}
            </h2>
            <p className={`truncate text-xs ${muted}`}>
              {groupManagement?.group.name ?? t('AdminStudentSearch.loading')}
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <Link
              to={fullPagePath}
              className={`${btnSecondary} w-full justify-center text-xs sm:w-auto`}
              onClick={onClose}
            >
              <ExternalLink size={14} />
              <span className='sm:hidden'>{t('AdminStudentSearch.openFullPageShort')}</span>
              <span className='hidden sm:inline'>{t('AdminStudentSearch.openFullPage')}</span>
            </Link>
            <button
              type='button'
              className='absolute right-3 top-3 rounded-lg p-1.5 sm:static'
              onClick={onClose}
              aria-label={t('common.close')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5'>
          <StudentNotesPanel studentId={studentId} readOnly={isArchived} compact />

          {isLoading && !rosterStudent ? (
            <div className={`mt-6 flex items-center gap-2 py-6 text-sm ${muted}`}>
              <Loader2 size={18} className='animate-spin' />
              {t('AdminStudentSearch.cabinetLoading')}
            </div>
          ) : !rosterStudent ? (
            <p className='mt-6 py-6 text-sm text-red-600'>
              {t('AdminStudentSearch.cabinetLoadError')}
            </p>
          ) : (
            <div className='mt-6'>
              <GroupStudentCabinet
                groupId={groupId}
                student={rosterStudent}
                onClose={onClose}
                onTransfer={setTransferStudent}
                onArchive={() => {
                  void mutations.archiveStudent.mutateAsync(studentId).then(onClose);
                }}
                mutation={mutations.updateStudent}
                archiving={mutations.archiveStudent.isPending}
                readOnly={isArchived}
                embedded
                hideChrome
                hideNotes
              />
            </div>
          )}
        </div>
      </div>

      <GroupStudentTransferModal
        open={transferStudent != null}
        groupId={groupId}
        student={transferStudent}
        onClose={() => setTransferStudent(null)}
        mutation={mutations.transferStudent}
      />
    </div>,
    getModalRoot(),
  );
}
