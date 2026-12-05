import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPortal } from 'react-dom';
import { X, ClipboardList, Loader2, Lock } from 'lucide-react';
import {
  attendanceJournalSchema,
  parseAttendanceGrade,
  type AttendanceJournalFormValues,
} from '@/features/schedule/schemas/lessonSchema';
import type { AttendanceRecordInput, AttendanceStatus, Lesson } from '@/types/schedule';
import {
  formatLessonRange,
  isLessonCancelled,
  lessonStatusClasses,
  lessonStatusLabel,
  lessonNumberWithPrefix,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { getModalRoot } from '@/utils/modalRoot';
import { fetchTeacherGroupStudents } from '@/api/teacher';
import { fetchAdminGroup } from '@/api/admin';
import {
  borderDefault,
  btnPrimary,
  input,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  surfaceMuted,
  textBody,
  textMutedSm,
} from '@/styles/theme';

interface ScheduleStudentRow {
  id: number;
  name: string;
  email?: string;
}

interface AttendanceJournalModalProps {
  open: boolean;
  lesson: Lesson | null;
  submitting?: boolean;
  viewOnly?: boolean;
  adminView?: boolean;
  onClose: () => void;
  onSave: (lessonId: number, records: AttendanceRecordInput[]) => Promise<void>;
}

const STATUS_BUTTONS: {
  value: AttendanceStatus;
  label: string;
  emoji: string;
  activeClass: string;
}[] = [
  {
    value: 'present',
    label: 'Вчасно',
    emoji: '🟢',
    activeClass: 'border-emerald-500/60 bg-emerald-500/20 text-emerald-700 dark:text-emerald-100',
  },
  {
    value: 'late',
    label: 'Запізнився',
    emoji: '🟡',
    activeClass: 'border-amber-500/60 bg-amber-500/20 text-amber-700 dark:text-amber-100',
  },
  {
    value: 'absent',
    label: 'Не прийшов',
    emoji: '🔴',
    activeClass: 'border-rose-500/60 bg-rose-500/20 text-rose-700 dark:text-rose-100',
  },
  {
    value: 'excused',
    label: 'Поважна',
    emoji: '⚪',
    activeClass: 'border-slate-400/50 bg-slate-500/20 text-slate-700 dark:text-slate-200',
  },
];

const STATUS_IDLE =
  'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700';

export default function AttendanceJournalModal({
  open,
  lesson,
  submitting = false,
  viewOnly = false,
  adminView = false,
  onClose,
  onSave,
}: AttendanceJournalModalProps) {
  const [students, setStudents] = useState<ScheduleStudentRow[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useModalBodyScrollbarCompensation(open);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AttendanceJournalFormValues>({
    resolver: zodResolver(attendanceJournalSchema),
    defaultValues: { records: [] },
  });

  const { fields } = useFieldArray({ control, name: 'records' });

  useEffect(() => {
    if (!open || !lesson) {
      return;
    }

    const load = async () => {
      setLoadingStudents(true);
      try {
        let list: ScheduleStudentRow[] = [];
        if (adminView) {
          const group = await fetchAdminGroup(lesson.group_id);
          list = (group.students ?? []).map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email ?? undefined,
          }));
        } else {
          const { data } = await fetchTeacherGroupStudents(lesson.group_id);
          list = data.data?.students ?? [];
        }
        setStudents(list);

        const existing = new Map((lesson.attendance_records ?? []).map((r) => [r.student_id, r]));

        reset({
          records: list.map((s) => {
            const prev = existing.get(s.id);
            return {
              student_id: s.id,
              status: (prev?.status as AttendanceStatus) ?? 'present',
              grade: prev?.grade ?? '',
              notes: prev?.notes ?? '',
            };
          }),
        });
      } catch {
        setStudents([]);
        reset({ records: [] });
      } finally {
        setLoadingStudents(false);
      }
    };

    void load();
  }, [open, lesson, reset, adminView]);

  if (!open || !lesson) {
    return null;
  }

  const readOnly = viewOnly || isLessonCancelled(lesson);

  const submit = handleSubmit(async (values) => {
    if (readOnly) {
      return;
    }
    const records: AttendanceRecordInput[] = values.records.map((r) => ({
      student_id: r.student_id,
      status: r.status,
      grade: parseAttendanceGrade(r.grade),
      notes: r.notes || null,
    }));
    await onSave(lesson.id, records);
  });

  return createPortal(
    <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
      <button type='button' className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div className={`${modalPanel} max-w-2xl max-h-[90vh]`}>
        <div className={modalHeader}>
          <div className='min-w-0'>
            <div className='flex items-center gap-2'>
              <ClipboardList className='text-blue-600 dark:text-blue-400 shrink-0' size={20} />
              <h3 className={`font-bold truncate ${textBody}`}>Журнал відвідуваності</h3>
            </div>
            {lessonNumberWithPrefix(lesson) ? (
              <p className='text-xs font-semibold text-blue-700 dark:text-blue-300 mt-1'>
                {lessonNumberWithPrefix(lesson)}
              </p>
            ) : null}
            <p className={`text-xs mt-1 truncate ${textMutedSm}`}>{lessonTitle(lesson)}</p>
            <p className='text-[10px] text-slate-600 dark:text-slate-400'>
              {formatLessonRange(lesson.start_time, lesson.end_time)}
            </p>
            <span
              className={`inline-block mt-2 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${lessonStatusClasses(lesson)}`}
            >
              {lessonStatusLabel(lesson, 'teacher')}
            </span>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 shrink-0'
          >
            <X size={20} />
          </button>
        </div>

        {readOnly && isLessonCancelled(lesson) && (
          <div className='mx-5 mt-4 flex items-center gap-2 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-sm text-amber-800 dark:text-amber-200'>
            <Lock size={16} /> Заняття заблоковано — редагування неможливе
          </div>
        )}

        {viewOnly && !isLessonCancelled(lesson) && (
          <div className='mx-5 mt-4 flex items-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-sm text-blue-800 dark:text-blue-200'>
            <Lock size={16} /> Режим перегляду — зміни недоступні
          </div>
        )}

        <form onSubmit={(e) => void submit(e)} className='flex flex-col flex-1 min-h-0'>
          <div className='overflow-y-auto flex-1 p-5 space-y-3 schedule-modal-scroll'>
            {loadingStudents ? (
              <p className={`text-center py-8 animate-pulse ${textMutedSm}`}>
                Завантаження студентів…
              </p>
            ) : fields.length === 0 ? (
              <p className={`text-center py-8 ${textMutedSm}`}>У групі немає студентів</p>
            ) : (
              fields.map((field, index) => {
                const student = students.find((s) => s.id === field.student_id);
                return (
                  <div
                    key={field.id}
                    className={`rounded-xl border ${borderDefault} ${surfaceMuted} p-4 space-y-3`}
                  >
                    <input type='hidden' {...register(`records.${index}.student_id`)} />
                    <div>
                      <p className={`font-semibold text-sm ${textBody}`}>
                        {student?.name ?? 'Студент'}
                      </p>
                      {student?.email && (
                        <p className={`text-xs truncate ${textMutedSm}`}>{student.email}</p>
                      )}
                    </div>
                    <div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
                      <div className='col-span-2 sm:col-span-3'>
                        <label
                          className={`text-[10px] uppercase tracking-widest font-bold ${textMutedSm}`}
                        >
                          Статус
                        </label>
                        <input type='hidden' {...register(`records.${index}.status`)} />
                        <div className='mt-2 flex flex-wrap gap-2'>
                          {STATUS_BUTTONS.map((option) => {
                            const currentStatus = watch(`records.${index}.status`);
                            const isActive = currentStatus === option.value;

                            return (
                              <button
                                key={option.value}
                                type='button'
                                disabled={readOnly}
                                onClick={() =>
                                  setValue(`records.${index}.status`, option.value, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${isActive ? option.activeClass : STATUS_IDLE}`}
                              >
                                <span aria-hidden>{option.emoji}</span>
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label
                          className={`text-[10px] uppercase tracking-widest font-bold ${textMutedSm}`}
                        >
                          Оцінка
                        </label>
                        <input
                          type='number'
                          step={1}
                          min={0}
                          max={12}
                          disabled={readOnly}
                          {...register(`records.${index}.grade`)}
                          className={`mt-1 w-full rounded-lg px-2 py-2 text-sm disabled:opacity-50 ${input}`}
                          placeholder='0–12'
                        />
                      </div>
                      <div className='col-span-2 sm:col-span-1'>
                        <label
                          className={`text-[10px] uppercase tracking-widest font-bold ${textMutedSm}`}
                        >
                          Примітка
                        </label>
                        <input
                          type='text'
                          disabled={readOnly}
                          {...register(`records.${index}.notes`)}
                          className={`mt-1 w-full rounded-lg px-2 py-2 text-sm disabled:opacity-50 ${input}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            {errors.records && (
              <p className='text-xs text-red-600 dark:text-red-400'>
                {String(errors.records.message ?? 'Помилка валідації')}
              </p>
            )}
          </div>

          {!readOnly && (
            <div className={modalFooter}>
              <button
                type='button'
                onClick={onClose}
                className={`flex-1 py-3 rounded-xl border ${borderDefault} text-slate-400 dark:text-slate-500 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors`}
              >
                Скасувати
              </button>
              <button
                type='submit'
                disabled={submitting || loadingStudents}
                className={`flex-1 py-3 rounded-xl font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2 ${btnPrimary}`}
              >
                {submitting ? <Loader2 size={18} className='animate-spin' /> : null}
                Зберегти журнал
              </button>
            </div>
          )}
        </form>
      </div>
    </div>,
    getModalRoot(),
  );
}
