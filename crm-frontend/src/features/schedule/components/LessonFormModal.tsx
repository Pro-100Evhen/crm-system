import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Loader2, CalendarPlus, Repeat } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  lessonFormSchema,
  parseLessonTeacherId,
  selectedWeekdaysFromForm,
  type LessonFormValues,
} from '@/features/schedule/schemas/lessonSchema';
import type {
  BulkLessonPreviewPayload,
  Lesson,
  ScheduleCourse,
  ScheduleGroupCourse,
  ScheduleGroupRef,
  StoreLessonsBulkPayload,
} from '@/types/schedule';
import { previewLessonsBulk } from '@/api/schedule';
import { defaultLessonStartEnd } from '@/features/schedule/lib/lessonFormDefaults';
import {
  firstSchedulableGroupCourse,
  firstSchedulableGroupId,
  isGroupSchedulable,
  schedulableGroups,
} from '@/features/schedule/lib/scheduleGroupOptions';
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
  isLessonCancelled,
} from '@/utils/scheduleDisplay';
import ScheduleDateTimeField from './ScheduleDateTimeField';
import Select from '@/components/ui/Select';
import { detectTeacherScheduleConflict } from '@/utils/scheduleValidation';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { getModalRoot } from '@/utils/modalRoot';
import {
  btnPrimary,
  btnSecondary,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  panelInset,
  textPrimary,
} from '@/styles/theme';

interface TeacherOption {
  id: number;
  name: string;
}

export type LessonFormSubmitPayload = {
  group_course_id?: number;
  group_id: number;
  course_id: number;
  teacher_id: number | null;
  start_time: string;
  end_time: string;
  cancelled: boolean;
  repeating?: boolean;
  repeat?: StoreLessonsBulkPayload['repeat'];
};

export type LessonFormLockedContext = {
  groupId: number;
  groupName: string;
  teacherId?: number | null;
  teacherName?: string | null;
};

export interface LessonFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: Lesson | null;
  slotStart?: Date | null;
  lockedContext?: LessonFormLockedContext | null;
  presetGroupCourse?: ScheduleGroupCourse | null;
  presetTeacherId?: number | null;
  groups: ScheduleGroupRef[];
  courses: ScheduleCourse[];
  groupCourses?: ScheduleGroupCourse[];
  teachers: TeacherOption[];
  existingLessons?: Lesson[];
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: LessonFormSubmitPayload) => Promise<void>;
}

const emptyDefaults: LessonFormValues = {
  group_id: 0,
  course_id: 0,
  teacher_id: '',
  cancelled: false,
  start_time: '',
  end_time: '',
  repeating: false,
  repeat_mode: 'weekdays',
  frequency: 'weekly',
  repeat_count: 4,
  period_type: 'month',
  end_date: '',
  weekday_1: true,
  weekday_2: false,
  weekday_3: true,
  weekday_4: false,
  weekday_5: true,
  weekday_6: false,
  weekday_7: false,
};

const WEEKDAY_LABELS: { key: keyof LessonFormValues; label: string }[] = [
  { key: 'weekday_1', label: 'Пн' },
  { key: 'weekday_2', label: 'Вт' },
  { key: 'weekday_3', label: 'Ср' },
  { key: 'weekday_4', label: 'Чт' },
  { key: 'weekday_5', label: 'Пт' },
  { key: 'weekday_6', label: 'Сб' },
  { key: 'weekday_7', label: 'Нд' },
];

function buildBulkRepeat(values: LessonFormValues): StoreLessonsBulkPayload['repeat'] {
  if (values.repeat_mode === 'interval') {
    return {
      frequency: values.frequency ?? 'weekly',
      count: values.repeat_count ?? 1,
    };
  }

  const repeat: StoreLessonsBulkPayload['repeat'] = {
    by_weekdays: selectedWeekdaysFromForm(values),
  };

  if (values.period_type === 'month') {
    repeat.period = 'month';
  } else if (values.end_date) {
    repeat.end_date = values.end_date;
  }

  return repeat;
}

export default function LessonFormModal(props: LessonFormModalProps) {
  const {
    open,
    mode,
    initial,
    slotStart,
    lockedContext = null,
    presetGroupCourse = null,
    presetTeacherId = null,
    groups,
    courses,
    groupCourses = [],
    teachers,
    existingLessons = [],
    submitting = false,
    onClose,
    onSubmit,
  } = props;
  const { t } = useTranslation();
  const isGroupLocked = lockedContext != null;
  useModalBodyScrollbarCompensation(open);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<BulkLessonPreviewPayload | null>(null);
  const [selectedGroupCourseId, setSelectedGroupCourseId] = useState<number | ''>('');

  const schedulableGroupList = useMemo(() => schedulableGroups(groups), [groups]);

  const availableGroupCourses = useMemo(() => {
    const pool = lockedContext
      ? groupCourses.filter((row) => row.group_id === lockedContext.groupId)
      : groupCourses;

    return pool.filter((row) => schedulableGroupList.some((group) => group.id === row.group_id));
  }, [groupCourses, lockedContext, schedulableGroupList]);

  const useGroupCoursePicker = mode === 'create' && availableGroupCourses.length > 0;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LessonFormValues>({
    resolver: zodResolver(lessonFormSchema) as Resolver<LessonFormValues>,
    defaultValues: emptyDefaults,
  });

  const watched = watch([
    'teacher_id',
    'group_id',
    'start_time',
    'end_time',
    'repeating',
    'repeat_mode',
    'frequency',
    'repeat_count',
    'period_type',
    'end_date',
    'weekday_1',
    'weekday_2',
    'weekday_3',
    'weekday_4',
    'weekday_5',
    'weekday_6',
    'weekday_7',
  ]);

  const [
    teacherId,
    groupId,
    startTime,
    endTime,
    repeating,
    repeatMode,
    frequency,
    repeatCount,
    periodType,
    endDate,
    w1,
    w2,
    w3,
    w4,
    w5,
    w6,
    w7,
  ] = watched;

  const weekdays = useMemo(
    () =>
      [w1, w2, w3, w4, w5, w6, w7]
        .map((checked, index) => (checked ? index + 1 : null))
        .filter((d): d is number => d != null),
    [w1, w2, w3, w4, w5, w6, w7],
  );

  const courseOptionsForGroup = useMemo(() => {
    if (groupId <= 0) {
      return courses.map((course) => ({ value: course.id, label: course.name }));
    }

    const linkedCourseIds = new Set(
      groupCourses.filter((row) => row.group_id === groupId).map((row) => row.course_id),
    );

    const linked = courses.filter((course) => linkedCourseIds.has(course.id));

    return (linked.length > 0 ? linked : courses).map((course) => ({
      value: course.id,
      label: course.name,
    }));
  }, [courses, groupCourses, groupId]);

  const teacherConflictMessage = useMemo(() => {
    if (!startTime || !endTime || !groupId) {
      return null;
    }
    return detectTeacherScheduleConflict({
      teacherId: parseLessonTeacherId(teacherId),
      groupId,
      groups,
      startTimeLocal: startTime,
      endTimeLocal: endTime,
      lessons: existingLessons,
      exceptLessonId: mode === 'edit' && initial ? initial.id : undefined,
      repeating: mode === 'create' && repeating,
      repeatMode: repeatMode ?? 'weekdays',
      frequency: frequency ?? 'weekly',
      repeatCount: repeatCount ?? 1,
      weekdays,
      periodType: periodType ?? 'month',
      endDate,
    });
  }, [
    teacherId,
    groupId,
    startTime,
    endTime,
    repeating,
    repeatMode,
    frequency,
    repeatCount,
    weekdays,
    periodType,
    endDate,
    groups,
    existingLessons,
    mode,
    initial,
  ]);

  useEffect(() => {
    setPreview(null);
  }, [
    startTime,
    endTime,
    repeating,
    repeatMode,
    frequency,
    repeatCount,
    periodType,
    endDate,
    weekdays,
  ]);

  useEffect(() => {
    if (teacherConflictMessage) {
      setError('teacher_id', { type: 'manual', message: teacherConflictMessage });
    } else {
      clearErrors('teacher_id');
    }
  }, [teacherConflictMessage, setError, clearErrors]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (mode === 'edit' && initial) {
      reset({
        group_id: initial.group_id,
        course_id: initial.course_id,
        teacher_id: initial.teacher_id ?? '',
        start_time: toDatetimeLocalValue(initial.start_time),
        end_time: toDatetimeLocalValue(initial.end_time),
        cancelled: isLessonCancelled(initial),
        repeating: false,
        repeat_mode: 'weekdays',
        frequency: 'weekly',
        repeat_count: 4,
        period_type: 'month',
        end_date: '',
        weekday_1: true,
        weekday_3: true,
        weekday_5: true,
        weekday_2: false,
        weekday_4: false,
        weekday_6: false,
        weekday_7: false,
      });
      return;
    }
    const defaults = defaultLessonStartEnd(slotStart);
    const initialGroupCourse =
      presetGroupCourse ??
      firstSchedulableGroupCourse(availableGroupCourses, groups) ??
      availableGroupCourses[0] ??
      null;
    const initialGroupId =
      initialGroupCourse?.group_id ?? lockedContext?.groupId ?? firstSchedulableGroupId(groups);
    const linkedCourseIds = new Set(
      groupCourses.filter((row) => row.group_id === initialGroupId).map((row) => row.course_id),
    );
    const initialCourseId =
      initialGroupCourse?.course_id ??
      courses.find((course) => linkedCourseIds.has(course.id))?.id ??
      courses[0]?.id ??
      0;
    const initialTeacherId = lockedContext?.teacherId ?? presetTeacherId ?? '';

    if (initialGroupCourse) {
      setSelectedGroupCourseId(initialGroupCourse.id);
    } else {
      setSelectedGroupCourseId('');
    }

    reset({
      ...emptyDefaults,
      group_id: initialGroupId,
      course_id: initialCourseId,
      teacher_id: initialTeacherId,
      ...defaults,
    });
  }, [
    open,
    mode,
    initial,
    slotStart,
    lockedContext,
    groups,
    courses,
    groupCourses,
    availableGroupCourses,
    presetGroupCourse,
    presetTeacherId,
    reset,
  ]);

  if (!open) {
    return null;
  }

  const submit = handleSubmit(async (values) => {
    if (teacherConflictMessage) {
      setError('teacher_id', { type: 'manual', message: teacherConflictMessage });
      return;
    }

    const selectedGroup = groups.find((group) => group.id === values.group_id);
    if (!isGroupLocked && selectedGroup && !isGroupSchedulable(selectedGroup)) {
      setError('group_id', {
        type: 'manual',
        message: t('Schedule.form.groupNotSchedulable'),
      });
      return;
    }

    const selectedGroupCourse = availableGroupCourses.find(
      (row) => row.id === selectedGroupCourseId,
    );

    const payload: LessonFormSubmitPayload = {
      ...(selectedGroupCourse ? { group_course_id: selectedGroupCourse.id } : {}),
      group_id: values.group_id,
      course_id: values.course_id,
      teacher_id: parseLessonTeacherId(values.teacher_id),
      cancelled: values.cancelled,
      start_time: fromDatetimeLocalValue(values.start_time),
      end_time: fromDatetimeLocalValue(values.end_time),
    };

    if (mode === 'create' && values.repeating) {
      payload.repeating = true;
      payload.repeat = buildBulkRepeat(values);
    }

    await onSubmit(payload);
  });

  const showRepeatFields = mode === 'create' && repeating;
  const showWeekdayMode = showRepeatFields && repeatMode === 'weekdays';
  const showIntervalMode = showRepeatFields && repeatMode === 'interval';

  const runPreview = async () => {
    const values = watch();
    if (!values.start_time || !values.end_time || !values.group_id || !values.course_id) {
      return;
    }
    setPreviewLoading(true);
    try {
      const selectedGroupCourse = availableGroupCourses.find(
        (row) => row.id === selectedGroupCourseId,
      );

      const result = await previewLessonsBulk({
        ...(selectedGroupCourse ? { group_course_id: selectedGroupCourse.id } : {}),
        group_id: values.group_id,
        course_id: values.course_id,
        teacher_id: parseLessonTeacherId(values.teacher_id),
        start_time: fromDatetimeLocalValue(values.start_time),
        end_time: fromDatetimeLocalValue(values.end_time),
        cancelled: values.cancelled,
        repeat: buildBulkRepeat(values),
      });
      setPreview(result);
      if (result.conflicts > 0) {
        notify(`Знайдено ${result.conflicts} конфлікт(ів) у розкладі викладача`, 'error');
      } else {
        notify(`Буде створено ${result.total} занять`, 'success');
      }
    } catch (e) {
      notify(getApiErrorMessage(e, 'Не вдалося переглянути розклад'), 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  return createPortal(
    <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
      <button type='button' className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div className={`${modalPanel} max-h-[90vh] max-w-lg`}>
        <div className={`${modalHeader} shrink-0`}>
          <div className='flex items-center gap-2'>
            <CalendarPlus className='text-blue-600 dark:text-blue-400' size={20} />
            <h3 className={`font-bold ${textPrimary}`}>
              {mode === 'create' ? 'Нове заняття' : 'Редагувати заняття'}
            </h3>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-xl p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)]'
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(e) => void submit(e)}
          className='flex flex-col flex-1 min-h-0 overflow-hidden'
        >
          <div className='schedule-modal-scroll flex-1 overflow-y-auto p-5 space-y-4'>
            {useGroupCoursePicker ? (
              <>
                <Select
                  id='lesson-group-course'
                  label='Курс у групі'
                  value={selectedGroupCourseId}
                  onChange={(value) => {
                    if (value === '') {
                      setSelectedGroupCourseId('');
                      setValue('group_id', 0);
                      setValue('course_id', 0);
                      return;
                    }

                    const row = availableGroupCourses.find((item) => item.id === value);
                    if (!row) {
                      return;
                    }

                    setSelectedGroupCourseId(row.id);
                    setValue('group_id', row.group_id);
                    setValue('course_id', row.course_id);
                  }}
                  options={availableGroupCourses.map((row) => ({
                    value: row.id,
                    label: `${row.course?.name ?? 'Курс'} — ${row.group?.name ?? `Група #${row.group_id}`}`,
                  }))}
                />
                {availableGroupCourses.length === 0 ? (
                  <p className='text-xs text-amber-700 dark:text-amber-300'>
                    Спочатку прив’яжіть курс до групи на сторінці «Курси».
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <Controller
                  name='group_id'
                  control={control}
                  render={({ field }) => (
                    <Select
                      id='lesson-group'
                      label='Група'
                      value={field.value > 0 ? field.value : ''}
                      onChange={(v) => {
                        const nextGroupId = v === '' ? 0 : v;
                        field.onChange(nextGroupId);

                        if (nextGroupId <= 0) {
                          return;
                        }

                        const linkedCourseIds = new Set(
                          groupCourses
                            .filter((row) => row.group_id === nextGroupId)
                            .map((row) => row.course_id),
                        );
                        const nextCourse =
                          courses.find((course) => linkedCourseIds.has(course.id)) ?? null;

                        if (nextCourse) {
                          setValue('course_id', nextCourse.id, { shouldValidate: true });
                        }
                      }}
                      options={
                        isGroupLocked
                          ? [{ value: lockedContext.groupId, label: lockedContext.groupName }]
                          : schedulableGroupList.map((group) => ({
                              value: group.id,
                              label: group.name,
                            }))
                      }
                      disabled={isGroupLocked}
                      clearable={!isGroupLocked}
                    />
                  )}
                />
                {errors.group_id && (
                  <p className='text-xs text-red-600 dark:text-red-400'>
                    {errors.group_id.message}
                  </p>
                )}

                <Controller
                  name='course_id'
                  control={control}
                  render={({ field }) => (
                    <Select
                      id='lesson-course'
                      label='Курс'
                      value={field.value > 0 ? field.value : ''}
                      onChange={(v) => field.onChange(v === '' ? 0 : v)}
                      options={courseOptionsForGroup}
                    />
                  )}
                />
                {errors.course_id && (
                  <p className='text-xs text-red-600 dark:text-red-400'>
                    {errors.course_id.message}
                  </p>
                )}
              </>
            )}

            <Controller
              name='teacher_id'
              control={control}
              render={({ field }) => (
                <Select
                  id='lesson-teacher'
                  label={isGroupLocked ? 'Викладач' : 'Викладач (необовʼязково)'}
                  placeholder={
                    isGroupLocked ? (lockedContext.teacherName ?? 'За групою') : 'За групою'
                  }
                  value={field.value === '' || field.value === undefined ? '' : Number(field.value)}
                  onChange={(v) => field.onChange(v === '' ? '' : v)}
                  options={
                    isGroupLocked && lockedContext.teacherId
                      ? [
                          {
                            value: lockedContext.teacherId,
                            label:
                              lockedContext.teacherName ?? `Викладач #${lockedContext.teacherId}`,
                          },
                        ]
                      : teachers.map((t) => ({ value: t.id, label: t.name }))
                  }
                  disabled={isGroupLocked}
                  clearable={!isGroupLocked}
                />
              )}
            />
            {errors.teacher_id && (
              <p className='text-xs text-red-600 dark:text-red-400'>{errors.teacher_id.message}</p>
            )}

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <Controller
                name='start_time'
                control={control}
                render={({ field }) => (
                  <ScheduleDateTimeField
                    id='lesson-start-time'
                    label='Початок'
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.start_time?.message}
                  />
                )}
              />
              <Controller
                name='end_time'
                control={control}
                render={({ field }) => (
                  <ScheduleDateTimeField
                    id='lesson-end-time'
                    label='Кінець'
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.end_time?.message}
                  />
                )}
              />
            </div>

            <p className={`text-xs leading-relaxed ${muted}`}>
              Статус заняття (заплановано / йде зараз / завершено) визначається автоматично за
              часом. Вручну можна лише позначити заняття як скасоване.
            </p>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-border)] ${panelInset} p-4`}
            >
              <input
                type='checkbox'
                {...register('cancelled')}
                className='mt-0.5 rounded border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-red-500 focus:ring-red-500 dark:text-red-400'
              />
              <span>
                <span className={`block text-sm font-semibold ${textPrimary}`}>Скасовано</span>
                <span className={`mt-0.5 block text-xs ${muted}`}>
                  Викладач не зможе редагувати журнал відвідуваності
                </span>
              </span>
            </label>

            {mode === 'create' && (
              <div
                className={`rounded-xl border border-[var(--color-border)] ${panelInset} space-y-3 p-4`}
              >
                <label className='flex items-center gap-3 cursor-pointer'>
                  <input
                    type='checkbox'
                    {...register('repeating')}
                    className='rounded border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-blue-600 focus:ring-blue-600 dark:text-blue-400'
                  />
                  <span className={`flex items-center gap-2 text-sm font-semibold ${textPrimary}`}>
                    <Repeat size={16} className='text-blue-600' />
                    Повторювати заняття
                  </span>
                </label>

                {showRepeatFields && (
                  <div className='space-y-3 pt-1'>
                    <Controller
                      name='repeat_mode'
                      control={control}
                      render={({ field }) => (
                        <Select
                          label='Режим генерації'
                          value={field.value}
                          onChange={(value) => field.onChange(value === '' ? 'weekdays' : value)}
                          options={[
                            { value: 'weekdays', label: 'Дні тижня (Пн/Ср/Пт…)' },
                            { value: 'interval', label: 'Інтервал (щодня / щотижня)' },
                          ]}
                          clearable={false}
                        />
                      )}
                    />

                    {showWeekdayMode && (
                      <>
                        <div>
                          <p
                            className={`mb-2 text-xs font-bold uppercase tracking-widest ${muted}`}
                          >
                            Дні тижня
                          </p>
                          <div className='flex flex-wrap gap-2'>
                            {WEEKDAY_LABELS.map(({ key, label }) => (
                              <label
                                key={key}
                                className='inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-sm text-[var(--color-text-primary)]'
                              >
                                <input
                                  type='checkbox'
                                  {...register(key)}
                                  className='rounded border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-blue-600 dark:text-blue-400'
                                />
                                {label}
                              </label>
                            ))}
                          </div>
                          {errors.weekday_1 && (
                            <p className='text-xs text-red-600 dark:text-red-400 mt-1'>
                              {errors.weekday_1.message}
                            </p>
                          )}
                        </div>

                        <Controller
                          name='period_type'
                          control={control}
                          render={({ field }) => (
                            <Select
                              label='Період'
                              value={field.value}
                              onChange={(value) => field.onChange(value === '' ? 'month' : value)}
                              options={[
                                { value: 'month', label: '1 місяць вперед' },
                                { value: 'end_date', label: 'До дати' },
                              ]}
                              clearable={false}
                            />
                          )}
                        />

                        {periodType === 'end_date' && (
                          <div>
                            <label
                              className={`text-xs font-bold uppercase tracking-widest ${muted}`}
                            >
                              Дата закінчення
                            </label>
                            <input
                              type='date'
                              {...register('end_date')}
                              className='mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2.5 text-sm text-[var(--color-text-primary)]'
                            />
                            {errors.end_date && (
                              <p className='text-xs text-red-600 dark:text-red-400 mt-1'>
                                {errors.end_date.message}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {showIntervalMode && (
                      <div className='grid grid-cols-2 gap-3'>
                        <Controller
                          name='frequency'
                          control={control}
                          render={({ field }) => (
                            <Select
                              label='Періодичність'
                              value={field.value ?? 'weekly'}
                              onChange={(value) => field.onChange(value === '' ? 'weekly' : value)}
                              options={[
                                { value: 'daily', label: 'Щодня' },
                                { value: 'weekly', label: 'Щотижня' },
                              ]}
                              clearable={false}
                            />
                          )}
                        />
                        <div>
                          <label className={`text-xs font-bold uppercase tracking-widest ${muted}`}>
                            Кількість
                          </label>
                          <input
                            type='number'
                            min={1}
                            max={52}
                            {...register('repeat_count')}
                            className='mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2.5 text-sm text-[var(--color-text-primary)]'
                          />
                          {errors.repeat_count && (
                            <p className='text-xs text-red-600 dark:text-red-400 mt-1'>
                              {errors.repeat_count.message}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      type='button'
                      disabled={previewLoading || Boolean(teacherConflictMessage)}
                      onClick={() => void runPreview()}
                      className='w-full py-2.5 rounded-xl border border-blue-500/40 text-blue-200 text-sm font-bold hover:bg-blue-600/10 disabled:opacity-40'
                    >
                      {previewLoading ? 'Перевірка…' : 'Переглянути генерацію'}
                    </button>

                    {preview && (
                      <p className={`text-xs ${muted}`}>
                        Занять: <span className={`font-bold ${textPrimary}`}>{preview.total}</span>
                        {preview.conflicts > 0 ? (
                          <span className='text-red-600 dark:text-red-400'>
                            {' '}
                            · конфліктів: {preview.conflicts}
                          </span>
                        ) : null}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={`${modalFooter} shrink-0 gap-3 p-5 pt-2`}>
            <button
              type='button'
              onClick={onClose}
              className={`flex-1 ${btnSecondary} py-3 font-bold`}
            >
              Скасувати
            </button>
            <button
              type='submit'
              disabled={submitting || Boolean(teacherConflictMessage)}
              className={`flex-1 ${btnPrimary} py-3 font-bold disabled:opacity-40`}
            >
              {submitting ? <Loader2 size={18} className='animate-spin' /> : null}
              Зберегти
            </button>
          </div>
        </form>
      </div>
    </div>,
    getModalRoot(),
  );
}
