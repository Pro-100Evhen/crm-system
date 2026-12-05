import { useFirstVisitSkeleton } from '@/hooks/useFirstVisitSkeleton';
import StudentNotesCountBadge from '@/components/students/StudentNotesCountBadge';
import TopProgressBar from '@/components/ui/TopProgressBar';
import LoadingCrossfade from '@/components/ui/LoadingCrossfade';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { useState, useEffect, Fragment } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { updateStudentGrade } from '@/api/teacher';
import { useSearchParams } from 'react-router-dom';
import { Users, GraduationCap, Clock, Star, Save, AlertCircle, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EmptyState from '@/components/EmptyState';
import StudentNotesPanel from '@/components/students/StudentNotesPanel';
import { card } from '@/styles/theme';
import { handleApiError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import {
  useTeacherDashboardGroups,
  teacherDashboardKeys,
  type TeacherDashboardGroup,
  type TeacherDashboardStudent,
} from '@/hooks/queries/useTeacherDashboardGroups';
import NotificationsPanel from '@/features/admin/components/notifications/NotificationsPanel';

function getStudentFullName(student: TeacherDashboardStudent): string {
  const raw = student.name?.trim();
  if (raw) return raw;
  const first = (student.first_name ?? '').trim();
  const last = (student.last_name ?? '').trim();
  const combined = [first, last].filter(Boolean).join(' ');
  return combined || '—';
}

function getStudentInitials(student: TeacherDashboardStudent): string {
  const full = getStudentFullName(student);
  if (full === '—') return '?';
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0].charAt(0);
    const b = parts[parts.length - 1].charAt(0);
    return (a + b).toUpperCase();
  }
  const word = parts[0];
  if (word.length <= 4) return word.toUpperCase();
  return word.charAt(0).toUpperCase();
}

export default function Teacher() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: groups = [], isLoading: loading, isError } = useTeacherDashboardGroups();
  const {
    showSkeleton,
    skeletonVisible,
    mountContent,
    contentVisible,
    showProgressBar,
    progressComplete,
  } = useFirstVisitSkeleton('teacher-dashboard', loading, 'teacher');
  const [selectedGroup, setSelectedGroup] = useState<TeacherDashboardGroup | null>(null);
  const [editingGrade, setEditingGrade] = useState<{ studentId: number; grade: number } | null>(
    null,
  );
  const [expandedNotesStudentId, setExpandedNotesStudentId] = useState<number | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0]);
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    const studentNotesParam = searchParams.get('studentNotes');
    if (!studentNotesParam || groups.length === 0) {
      return;
    }

    const studentId = Number(studentNotesParam);
    if (!Number.isFinite(studentId) || studentId <= 0) {
      return;
    }

    const groupWithStudent = groups.find((group) =>
      group.students.some((student) => student.id === studentId),
    );

    if (!groupWithStudent) {
      return;
    }

    setSelectedGroup(groupWithStudent);
    setExpandedNotesStudentId(studentId);

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('studentNotes');
    setSearchParams(nextParams, { replace: true });
  }, [groups, searchParams, setSearchParams]);

  const error = isError ? t('Teacher.loadError') : null;

  const handleUpdateGrade = async (groupId: number, studentId: number) => {
    if (!editingGrade) return;
    try {
      await updateStudentGrade(groupId, studentId, editingGrade.grade);

      queryClient.setQueryData<TeacherDashboardGroup[]>(teacherDashboardKeys.groups(), (prev) =>
        (prev ?? []).map((g) => {
          if (g.id !== groupId) return g;
          return {
            ...g,
            students: g.students.map((s) =>
              s.id === studentId ? { ...s, pivot: { ...s.pivot, grade: editingGrade.grade } } : s,
            ),
          };
        }),
      );

      if (selectedGroup?.id === groupId) {
        setSelectedGroup((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            students: prev.students.map((s) =>
              s.id === studentId ? { ...s, pivot: { ...s.pivot, grade: editingGrade.grade } } : s,
            ),
          };
        });
      }
      setEditingGrade(null);
    } catch (error) {
      handleApiError(error, ERROR_MESSAGES.teacher.gradeSaveFailed, { scope: 'Teacher' });
    }
  };

  const toggleNotes = (studentId: number) => {
    setExpandedNotesStudentId((prev) => (prev === studentId ? null : studentId));
  };

  return (
    <div className='relative w-full text-slate-700 dark:text-slate-300'>
      <TopProgressBar visible={showProgressBar} complete={progressComplete} fixed />
      <LoadingCrossfade
        showSkeleton={showSkeleton}
        skeletonVisible={skeletonVisible}
        mountContent={mountContent}
        contentVisible={contentVisible}
        skeleton={<SkeletonLayout variant='teacher-dashboard' />}
      >
        <div>
          <header className='mb-8'>
            <p className='mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400'>
              {t('TeacherLayout.groups')}
            </p>
            <h1 className='text-2xl font-bold text-slate-900 dark:text-slate-50'>
              {t('Teacher.myoffice')}
            </h1>
            <p className='mt-1 text-sm text-slate-500 dark:text-slate-400'>{t('Teacher.manage')}</p>
          </header>

          <section className='mb-8'>
            <NotificationsPanel surface='home' />
          </section>

          {error ? (
            <div className='mb-8 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-600 dark:text-red-400 rounded-lg flex items-center gap-3'>
              <AlertCircle size={20} />
              <span className='font-medium text-sm'>{error}</span>
            </div>
          ) : null}

          <div className='grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8'>
            <div className='space-y-6'>
              <div className='flex items-center justify-between'>
                <h2 className='text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2'>
                  <Users size={14} /> {t('Teacher.groups')}
                </h2>
                <span className='px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'>
                  {groups.length}
                </span>
              </div>

              <div className='space-y-3'>
                {groups.length === 0 ? (
                  <EmptyState
                    title={t('Teacher.noGroupsTitle')}
                    description={t('Teacher.noGroupsDescription')}
                  />
                ) : (
                  groups.map((group) => (
                    <div
                      key={group.id}
                      onClick={() => setSelectedGroup(group)}
                      className={`group relative p-5 rounded-xl border transition-all cursor-pointer bg-white dark:bg-slate-900 ${
                        selectedGroup?.id === group.id
                          ? 'border-blue-300 dark:border-blue-600 shadow-sm ring-1 ring-blue-100 dark:ring-blue-900/50'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {selectedGroup?.id === group.id ? (
                        <div className='absolute top-0 left-0 w-1 h-full bg-blue-600 rounded-l-xl' />
                      ) : null}

                      <div className='flex justify-between items-start mb-3'>
                        <h3 className='font-semibold text-lg text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors'>
                          {group.name}
                        </h3>
                        <div
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                            group.status === 'active'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : group.status === 'pending'
                                ? 'bg-amber-50 border-amber-200 text-amber-700'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {group.status}
                        </div>
                      </div>

                      <div className='flex items-center gap-5 text-xs font-medium text-slate-500 dark:text-slate-400'>
                        <div className='flex items-center gap-1.5'>
                          <GraduationCap size={14} className='text-blue-500' />
                          {t('common.studentsCount', { count: group.students?.length || 0 })}
                        </div>
                        <div className='flex items-center gap-1.5'>
                          <Clock size={14} className='text-blue-500' />
                          {t('common.progressPercent', { progress: group.progress })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className='relative'>
              {selectedGroup ? (
                <div className={`${card} p-6`}>
                  <div className='flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8'>
                    <h2 className='text-xl font-bold text-slate-900 dark:text-slate-50'>
                      {selectedGroup.name}
                    </h2>
                    <div className='flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300'>
                      <Users size={14} /> {t('Teacher.studentsList')}
                    </div>
                  </div>

                  <div className='overflow-x-auto -mx-1 px-1'>
                    <table className='w-full min-w-[320px]'>
                      <thead>
                        <tr className='text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide border-b border-slate-200 dark:border-slate-700'>
                          <th className='pb-4 px-2'>{t('Teacher.student')}</th>
                          <th className='pb-4 text-center'>{t('Teacher.rating')}</th>
                          <th className='pb-4 text-right px-2'>{t('Teacher.action')}</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                        {selectedGroup.students?.map((student) => (
                          <Fragment key={student.id}>
                            <tr className='group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors'>
                              <td className='py-4 px-2'>
                                <div className='flex items-center gap-3'>
                                  <div className='w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-800 flex items-center justify-center font-semibold text-blue-700 dark:text-blue-300 text-xs'>
                                    {getStudentInitials(student)}
                                  </div>
                                  <div>
                                    <p className='font-medium text-slate-900 dark:text-slate-100'>
                                      {getStudentFullName(student)}
                                    </p>
                                    <p className='text-xs text-slate-500 dark:text-slate-400'>
                                      {student.email}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className='py-4 text-center'>
                                {editingGrade?.studentId === student.id ? (
                                  <input
                                    type='number'
                                    className='w-16 bg-white dark:bg-slate-900 border-2 border-blue-500 dark:border-blue-400 rounded-lg py-1 text-center font-semibold text-blue-700 dark:text-blue-300 outline-none'
                                    value={editingGrade.grade}
                                    onChange={(e) =>
                                      setEditingGrade({
                                        studentId: student.id,
                                        grade: parseInt(e.target.value) || 0,
                                      })
                                    }
                                    autoFocus
                                  />
                                ) : (
                                  <span
                                    className={`text-lg font-bold ${
                                      student.pivot?.grade >= 90
                                        ? 'text-emerald-600'
                                        : 'text-blue-600'
                                    }`}
                                  >
                                    {student.pivot?.grade ?? 0}
                                  </span>
                                )}
                              </td>
                              <td className='py-4 text-right px-2'>
                                <div className='flex items-center justify-end gap-1'>
                                  <button
                                    type='button'
                                    onClick={() => toggleNotes(student.id)}
                                    className={`relative p-2 rounded-lg transition-colors border ${
                                      expandedNotesStudentId === student.id
                                        ? 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/10 dark:border-amber-500/30'
                                        : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50 border-transparent hover:border-amber-100 dark:hover:text-amber-400 dark:hover:bg-amber-500/10'
                                    }`}
                                    title={t('StudentNotes.title')}
                                  >
                                    <StickyNote size={18} />
                                    <StudentNotesCountBadge
                                      count={student.active_notes_count ?? 0}
                                      className='absolute -right-1 -top-1 min-w-[18px] px-1 py-0 text-[9px]'
                                    />
                                  </button>
                                  {editingGrade?.studentId === student.id ? (
                                    <button
                                      type='button'
                                      onClick={() =>
                                        handleUpdateGrade(selectedGroup.id, student.id)
                                      }
                                      className='p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors'
                                    >
                                      <Save size={18} />
                                    </button>
                                  ) : (
                                    <button
                                      type='button'
                                      onClick={() =>
                                        setEditingGrade({
                                          studentId: student.id,
                                          grade: student.pivot?.grade || 0,
                                        })
                                      }
                                      className='p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors border border-transparent hover:border-blue-100 dark:hover:border-blue-800'
                                    >
                                      <Star size={18} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                            {expandedNotesStudentId === student.id ? (
                              <tr key={`${student.id}-notes`}>
                                <td colSpan={3} className='px-2 pb-4'>
                                  <StudentNotesPanel studentId={student.id} compact />
                                </td>
                              </tr>
                            ) : null}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className='h-full min-h-[400px] flex flex-col items-center justify-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-10 text-slate-500 dark:text-slate-400'>
                  <Users size={40} className='text-slate-300 dark:text-slate-600 mb-4' />
                  <p className='text-sm font-medium'>{t('Teacher.p1')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </LoadingCrossfade>
    </div>
  );
}
