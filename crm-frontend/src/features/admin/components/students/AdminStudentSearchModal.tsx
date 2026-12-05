import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Search, UserRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { StudentListItem } from '@/api/students';
import StudentNotesCountBadge from '@/components/students/StudentNotesCountBadge';
import AdminStudentCabinetModal from '@/features/admin/components/students/AdminStudentCabinetModal';
import StudentNotesPanel from '@/components/students/StudentNotesPanel';
import { buildStudentSearchText } from '@/features/admin/lib/studentSearchText';
import { filterBySearchQuery } from '@/features/admin/lib/adminSearch';
import { useStudents } from '@/hooks/queries/useStudents';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import {
  btnSecondary,
  inputSearch,
  modalOverlay,
  modalPanel,
  muted,
  textPrimary,
  textSecondary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface AdminStudentSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AdminStudentSearchModal({ open, onClose }: AdminStudentSearchModalProps) {
  const { t } = useTranslation();
  const { data: students = [], isLoading, isError } = useStudents();
  const [query, setQuery] = useState('');
  const [pickedStudent, setPickedStudent] = useState<StudentListItem | null>(null);
  const [pickedGroupId, setPickedGroupId] = useState<number | null>(null);
  const [cabinetOpen, setCabinetOpen] = useState(false);

  useModalBodyScrollbarCompensation(open || cabinetOpen);

  const filtered = useMemo(
    () => filterBySearchQuery(students, query, buildStudentSearchText),
    [students, query],
  );

  const reset = () => {
    setQuery('');
    setPickedStudent(null);
    setPickedGroupId(null);
    setCabinetOpen(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const openCabinet = (student: StudentListItem, groupId: number) => {
    setPickedStudent(student);
    setPickedGroupId(groupId);
    setCabinetOpen(true);
  };

  const handleSelectStudent = (student: StudentListItem) => {
    const groups = student.groups ?? [];
    if (groups.length === 0) {
      return;
    }
    if (groups.length === 1) {
      openCabinet(student, groups[0].id);
      return;
    }
    setPickedStudent(student);
    setPickedGroupId(null);
  };

  const handleSelectGroup = (groupId: number) => {
    if (!pickedStudent) return;
    openCabinet(pickedStudent, groupId);
  };

  if (!open && !cabinetOpen) {
    return null;
  }

  if (cabinetOpen && pickedStudent && pickedGroupId) {
    return createPortal(
      <AdminStudentCabinetModal
        open={cabinetOpen}
        groupId={pickedGroupId}
        studentId={pickedStudent.id}
        studentName={pickedStudent.name}
        onClose={handleClose}
      />,
      getModalRoot(),
    );
  }

  if (!open) {
    return null;
  }

  const showGroupPicker = pickedStudent && (pickedStudent.groups?.length ?? 0) > 1;

  return createPortal(
    <div className='fixed inset-0 z-[120] flex flex-col justify-end sm:items-center sm:justify-start sm:p-4 sm:pt-[10vh]'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.close')}
        onClick={handleClose}
      />
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='admin-student-search-title'
        className={`${modalPanel} relative z-10 flex max-h-[min(88dvh,640px)] w-full flex-col overflow-hidden rounded-t-2xl sm:max-h-[min(72dvh,640px)] sm:max-w-xl sm:rounded-2xl`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className='mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-[var(--color-border)] sm:hidden' />

        <div className='flex items-center justify-between border-b border-[var(--color-border-subtle)] px-4 py-3 sm:px-5'>
          <h2 id='admin-student-search-title' className={`text-base font-bold ${textPrimary}`}>
            {showGroupPicker
              ? t('AdminStudentSearch.pickGroupTitle')
              : t('AdminStudentSearch.title')}
          </h2>
          <button type='button' onClick={handleClose} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </div>

        {showGroupPicker ? (
          <div className='min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 sm:p-5'>
            <p className={`text-sm ${textSecondary}`}>
              {t('AdminStudentSearch.pickGroupHint', { name: pickedStudent.name })}
            </p>
            <StudentNotesPanel studentId={pickedStudent.id} readOnly compact />
            <ul className='space-y-2'>
              {pickedStudent.groups?.map((group) => (
                <li key={group.id}>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] px-3 py-3 text-left text-sm transition-colors hover:border-blue-300 hover:bg-blue-50/60 dark:hover:border-blue-500/40 dark:hover:bg-blue-500/10'
                    onClick={() => handleSelectGroup(group.id)}
                  >
                    <span className='min-w-0 font-medium break-words'>{group.name}</span>
                    <span className={`shrink-0 text-xs ${muted}`}>#{group.id}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type='button'
              className={`${btnSecondary} w-full text-xs`}
              onClick={() => setPickedStudent(null)}
            >
              {t('AdminStudentSearch.backToSearch')}
            </button>
          </div>
        ) : (
          <>
            <div className='border-b border-[var(--color-border-subtle)] px-4 py-3 sm:px-5'>
              <div className='relative'>
                <Search
                  size={16}
                  className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
                />
                <input
                  type='search'
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('AdminStudentSearch.placeholder')}
                  className={inputSearch}
                />
              </div>
            </div>

            <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:p-3'>
              {isLoading ? (
                <div className={`flex items-center gap-2 px-2 py-6 text-sm ${muted}`}>
                  <Loader2 size={16} className='animate-spin' />
                  {t('AdminStudentSearch.loading')}
                </div>
              ) : isError ? (
                <p className='px-2 py-6 text-sm text-red-600'>
                  {t('AdminStudentSearch.loadError')}
                </p>
              ) : filtered.length === 0 ? (
                <p className={`px-2 py-6 text-center text-sm ${muted}`}>
                  {query.trim()
                    ? t('AdminStudentSearch.emptyFiltered')
                    : t('AdminStudentSearch.empty')}
                </p>
              ) : (
                <ul className='space-y-1'>
                  {filtered.slice(0, 30).map((student) => {
                    const groups = student.groups ?? [];
                    const hasGroups = groups.length > 0;

                    return (
                      <li key={student.id}>
                        <button
                          type='button'
                          disabled={!hasGroups}
                          className='flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--color-hover-surface)] disabled:cursor-not-allowed disabled:opacity-50'
                          onClick={() => handleSelectStudent(student)}
                        >
                          <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300'>
                            <UserRound size={16} />
                          </div>
                          <div className='min-w-0 flex-1'>
                            <p className='flex flex-wrap items-center gap-2 text-sm font-semibold break-words'>
                              {student.name}
                              <StudentNotesCountBadge count={student.active_notes_count ?? 0} />
                            </p>
                            {student.email ? (
                              <p className={`truncate text-xs ${muted}`}>{student.email}</p>
                            ) : null}
                            {groups.length > 0 ? (
                              <p
                                className={`mt-1 text-xs leading-relaxed break-words ${textSecondary}`}
                              >
                                {groups.map((group) => group.name).join(' · ')}
                              </p>
                            ) : (
                              <p className='mt-1 text-xs text-amber-700 dark:text-amber-300'>
                                {t('AdminStudentSearch.noGroups')}
                              </p>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div
              className={`hidden border-t border-[var(--color-border-subtle)] px-4 py-2 text-xs sm:block ${muted}`}
            >
              {t('AdminStudentSearch.hint')}
            </div>
          </>
        )}
      </div>
    </div>,
    getModalRoot(),
  );
}
