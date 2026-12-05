import { useCallback, useEffect, useMemo, useState } from 'react';
import type { View } from 'react-big-calendar';
import { useTranslation } from 'react-i18next';

import type { Lesson, LessonFilters } from '@/types/schedule';
import type { LessonFormSubmitPayload } from '@/features/schedule/components/LessonFormModal';
import {
  SCHEDULE_CALENDAR_VIEWS,
  SCHEDULE_DEFAULT_VIEW,
  SCHEDULE_LESSONS_PER_PAGE,
  SCHEDULE_NOTIFY_SUCCESS_MS,
} from '@/features/schedule/config/scheduleConstants';
import { useScheduleFilters } from '@/features/schedule/hooks/useScheduleFilters';
import { useScheduleQueryErrors } from '@/features/schedule/hooks/useScheduleQueryErrors';
import { lessonsToCalendarEvents } from '@/features/schedule/lib/scheduleCalendarEvents';
import { buildScheduleCalendarMessages } from '@/features/schedule/lib/scheduleCalendarMessages';
import { formatScheduleLessonCountLabel } from '@/features/schedule/lib/scheduleFilters';
import { toIdNameSelectOptions } from '@/features/schedule/lib/scheduleSelectOptions';
import { useAllLessonsForConflicts, useLessons, useScheduleMeta } from '@/hooks/queries/useLessons';
import { useLessonMutations } from '@/hooks/queries/useLessonMutations';
import { getApiErrorMessage, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { createLogger } from '@/lib/logger';
import { notify } from '@/utils/notify';
import { calendarVisibleRange } from '@/utils/scheduleCalendar';
import { lessonMatchesSearchFilters } from '@/utils/scheduleLessonFilters';

const scheduleLog = createLogger('Schedule');

function logSchedulableGroups(groups: { id: number; name: string; status?: string }[]): void {
  const pending = groups.filter((group) => group.status === 'pending').length;
  scheduleLog.debug('schedule meta groups', {
    total: groups.length,
    pending,
    active: groups.length - pending,
  });
}

export function useScheduleTab() {
  const { t } = useTranslation();

  const [view, setView] = useState<View>(SCHEDULE_DEFAULT_VIEW);
  const [date, setDate] = useState(() => new Date());
  const [showMore, setShowMore] = useState<{ date: Date; lessons: Lesson[] } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [slotStart, setSlotStart] = useState<Date | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  const visibleRange = useMemo(() => calendarVisibleRange(view, date), [view, date]);

  const {
    data: meta,
    isLoading: metaLoading,
    isFetching: metaFetching,
    isError: metaError,
    error: metaErrorDetail,
  } = useScheduleMeta();

  const groups = useMemo(() => meta?.groups ?? [], [meta?.groups]);
  const courses = meta?.courses ?? [];
  const teachers = useMemo(() => meta?.teachers ?? [], [meta?.teachers]);

  const filters = useScheduleFilters(teachers);

  const lessonFilters = useMemo<LessonFilters>(
    () => ({
      per_page: SCHEDULE_LESSONS_PER_PAGE,
      from: visibleRange.from,
      to: visibleRange.to,
      ...(filters.groupFilter !== '' ? { group_id: filters.groupFilter } : {}),
      ...(filters.teacherFilter !== '' ? { teacher_id: filters.teacherFilter } : {}),
    }),
    [visibleRange, filters.groupFilter, filters.teacherFilter],
  );

  const {
    data: lessonsData,
    isLoading: lessonsLoading,
    isFetching: lessonsFetching,
    isError: lessonsError,
    error: lessonsErrorDetail,
  } = useLessons(lessonFilters, !metaLoading);

  const { data: allLessonsData } = useAllLessonsForConflicts();

  const {
    createMutation,
    updateMutation,
    deleteMutation,
    bulkMutation,
    isSubmitting,
    invalidateSchedule,
  } = useLessonMutations();

  const lessons = useMemo(() => lessonsData?.lessons ?? [], [lessonsData?.lessons]);
  const allLessons = allLessonsData?.lessons ?? [];

  const filteredLessons = useMemo(
    () => lessons.filter((lesson) => lessonMatchesSearchFilters(lesson, filters.searchFilters)),
    [lessons, filters.searchFilters],
  );

  const events = useMemo(() => lessonsToCalendarEvents(filteredLessons), [filteredLessons]);

  const groupFilterOptions = useMemo(() => toIdNameSelectOptions(groups), [groups]);
  const teacherFilterOptions = useMemo(() => toIdNameSelectOptions(teachers), [teachers]);

  const lessonCountLabel = useMemo(
    () => formatScheduleLessonCountLabel(filteredLessons.length, lessons.length, t),
    [filteredLessons.length, lessons.length, t],
  );

  const calendarMessages = useMemo(() => buildScheduleCalendarMessages(t), [t]);

  useScheduleQueryErrors(
    { isError: metaError, error: metaErrorDetail },
    ERROR_MESSAGES.schedule.loadFailed,
    ERROR_MESSAGES.schedule.loadFailed,
  );

  useScheduleQueryErrors(
    { isError: lessonsError, error: lessonsErrorDetail },
    ERROR_MESSAGES.schedule.loadFailed,
    ERROR_MESSAGES.schedule.loadFailed,
  );

  useEffect(() => {
    if (groups.length > 0) {
      logSchedulableGroups(groups);
    }
  }, [groups]);

  useEffect(() => {
    scheduleLog.debug('calendar state', {
      view,
      range: visibleRange,
      lessons: lessons.length,
      loading: lessonsLoading || metaLoading,
    });
  }, [view, visibleRange, lessons.length, lessonsLoading, metaLoading]);

  const openCreate = useCallback((start?: Date) => {
    setFormMode('create');
    setEditingLesson(null);
    setSlotStart(start ?? null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((lesson: Lesson) => {
    setSelectedLesson(lesson);
    setFormMode('edit');
    setEditingLesson(lesson);
    setSlotStart(null);
    setFormOpen(true);
  }, []);

  const closeForm = useCallback(() => setFormOpen(false), []);

  const handleFormSubmit = useCallback(
    async (payload: LessonFormSubmitPayload) => {
      try {
        if (formMode === 'create' && payload.repeating && payload.repeat) {
          const created = await bulkMutation.mutateAsync({
            group_id: payload.group_id,
            course_id: payload.course_id,
            teacher_id: payload.teacher_id,
            start_time: payload.start_time,
            end_time: payload.end_time,
            cancelled: payload.cancelled,
            repeat: payload.repeat,
          });
          notify(
            t('Schedule.success.bulkCreated', { count: created.length }),
            'success',
            SCHEDULE_NOTIFY_SUCCESS_MS,
          );
        } else if (formMode === 'create') {
          await createMutation.mutateAsync(payload);
          notify(t('Schedule.success.created'), 'success', SCHEDULE_NOTIFY_SUCCESS_MS);
        } else if (editingLesson) {
          await updateMutation.mutateAsync({ id: editingLesson.id, payload });
          notify(t('Schedule.success.updated'), 'success', SCHEDULE_NOTIFY_SUCCESS_MS);
        }
        setFormOpen(false);
      } catch (error) {
        logError('Schedule', ERROR_MESSAGES.schedule.saveFailed, error);
        notify(getApiErrorMessage(error, ERROR_MESSAGES.schedule.saveFailed), 'error');
      }
    },
    [bulkMutation, createMutation, editingLesson, formMode, t, updateMutation],
  );

  const handleDelete = useCallback(
    async (lesson: Lesson) => {
      if (!window.confirm(t('Schedule.confirmDelete'))) {
        return;
      }
      try {
        await deleteMutation.mutateAsync(lesson.id);
        notify(t('Schedule.success.deleted'), 'success', SCHEDULE_NOTIFY_SUCCESS_MS);
        setSelectedLesson(null);
      } catch (error) {
        logError('Schedule', ERROR_MESSAGES.schedule.deleteFailed, error);
        notify(getApiErrorMessage(error, ERROR_MESSAGES.schedule.deleteFailed), 'error');
      }
    },
    [deleteMutation, t],
  );

  const refresh = useCallback(() => {
    invalidateSchedule();
  }, [invalidateSchedule]);

  const handleShowMore = useCallback((calendarEvents: object[], slotDate: Date) => {
    const list = calendarEvents
      .map((event) => (event as { resource?: Lesson }).resource)
      .filter(Boolean) as Lesson[];
    setShowMore({ date: slotDate, lessons: list });
  }, []);

  const closeShowMore = useCallback(() => setShowMore(null), []);

  const showCalendarSkeleton = metaLoading || (lessonsLoading && lessonsData == null);
  const isCalendarRefreshing = (metaFetching || lessonsFetching) && !showCalendarSkeleton;

  return {
    view,
    setView,
    date,
    setDate,
    calendarViews: SCHEDULE_CALENDAR_VIEWS,
    calendarMessages,
    events,
    showMore,
    closeShowMore,
    handleShowMore,
    formOpen,
    formMode,
    editingLesson,
    slotStart,
    selectedLesson,
    setSelectedLesson,
    openCreate,
    openEdit,
    closeForm,
    handleFormSubmit,
    handleDelete,
    refresh,
    isCalendarRefreshing,
    showCalendarSkeleton,
    isSubmitting,
    metaLoading,
    groups,
    courses,
    teachers,
    allLessons,
    filteredLessons,
    lessonCountLabel,
    ...filters,
    groupFilterOptions,
    teacherFilterOptions,
  };
}

export type UseScheduleTabReturn = ReturnType<typeof useScheduleTab>;
