import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Calendar as BigCalendar,
  type ToolbarProps,
  type View,
  type SlotInfo,
} from 'react-big-calendar';
import { ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import type { Lesson, LessonFilters } from '@/types/schedule';
import type { LessonFormSubmitPayload } from './LessonFormModal';
import {
  SCHEDULE_CALENDAR_VIEWS,
  SCHEDULE_CALENDAR_SCROLL_TO_TIME,
} from '@/features/schedule/config/scheduleConstants';
import { ScheduleCalendarActionsContext } from '@/features/schedule/context/ScheduleCalendarActionsContext';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import { SCHEDULE_CALENDAR_FORMATS } from '@/features/schedule/lib/scheduleCalendarFormats';
import { scheduleCalendarLocalizer } from '@/features/schedule/lib/scheduleCalendarLocalizer';
import { buildScheduleCalendarMessages } from '@/features/schedule/lib/scheduleCalendarMessages';
import { scheduleDayLayoutAlgorithm } from '@/features/schedule/lib/scheduleDayLayoutAlgorithm';
import { applyMonthViewOverlapGrouping } from '@/features/schedule/lib/scheduleMonthOverlapGrouping';
import { useAllLessonsForConflicts, useLessons, useScheduleMeta } from '@/hooks/queries/useLessons';
import { useLessonMutations } from '@/hooks/queries/useLessonMutations';
import { getApiErrorMessage, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { useAuth } from '@/context/AuthContext';
import { createLogger } from '@/lib/logger';
import { userCanManageSchedule, userCanViewAccounting } from '@/lib/roleAccess';
import { notify } from '@/utils/notify';
import {
  formatLessonClockRange,
  lessonCalendarTitle,
  lessonNumberWithPrefix,
  lessonStatusLabel,
  lessonTitle,
  getScheduleLegendItems,
} from '@/utils/scheduleDisplay';
import {
  calendarVisibleRange,
  lessonCalendarEventStyle,
  type ScheduleCalendarEvent,
} from '@/utils/scheduleCalendar';
import LessonNumberBadge from './LessonNumberBadge';
import LessonFormModal from './LessonFormModal';
import ScheduleCourseColorEditor from './ScheduleCourseColorEditor';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import Collapsible from '@/components/ui/Collapsible';
import ScheduleCalendarToolbar from './ScheduleCalendarToolbar';
import LessonCalendarEvent from './LessonCalendarEvent';
import ScheduleDayColumnHeader from './ScheduleDayColumnHeader';
import ScheduleTimeGutterHeader from './ScheduleTimeGutterHeader';
import ScheduleSearchFilters from './ScheduleSearchFilters';
import ShowMoreEventsModal from './ShowMoreEventsModal';
import ScheduleWorkloadPanel from './ScheduleWorkloadPanel';
import SchedulePageHeader from './SchedulePageHeader';
import Select from '@/components/ui/Select';
import { resolvePresetGroupCourse } from '@/features/schedule/lib/scheduleGroupOptions';
import type { ScheduleGroupCourse } from '@/types/schedule';
import {
  EMPTY_SCHEDULE_SEARCH,
  hasActiveScheduleSearch,
  lessonMatchesSearchFilters,
  type ScheduleLessonSearchFilters,
} from '@/utils/scheduleLessonFilters';

const scheduleLog = createLogger('Schedule');

export default function ScheduleTab() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canManageSchedule = userCanManageSchedule(user);
  const showWorkloadPanel = userCanViewAccounting(user);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { culture, language, locale } = useScheduleCalendarCulture();
  const calendarMessages = useMemo(() => buildScheduleCalendarMessages(t), [t]);
  const [view, setView] = useState<View>('week');
  const [date, setDate] = useState(new Date());
  const [selectedGroupCourseId, setSelectedGroupCourseId] = useState<number | ''>('');
  const [groupFilter, setGroupFilter] = useState<number | ''>('');
  const [teacherFilter, setTeacherFilter] = useState<number | ''>('');
  const [searchFilters, setSearchFilters] =
    useState<ScheduleLessonSearchFilters>(EMPTY_SCHEDULE_SEARCH);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [showMore, setShowMore] = useState<{
    date: Date;
    lessons: Lesson[];
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [slotStart, setSlotStart] = useState<Date | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [createPresetGroupCourse, setCreatePresetGroupCourse] =
    useState<ScheduleGroupCourse | null>(null);

  const visibleRange = useMemo(() => calendarVisibleRange(view, date), [view, date]);

  const lessonFilters = useMemo<LessonFilters>(
    () => ({
      per_page: 500,
      from: visibleRange.from,
      to: visibleRange.to,
      ...(selectedGroupCourseId !== '' ? { group_course_id: selectedGroupCourseId } : {}),
      ...(groupFilter !== '' ? { group_id: groupFilter } : {}),
      ...(teacherFilter !== '' ? { teacher_id: teacherFilter } : {}),
    }),
    [visibleRange, selectedGroupCourseId, groupFilter, teacherFilter],
  );

  const {
    data: meta,
    isLoading: metaLoading,
    isFetching: metaFetching,
    isError: metaError,
    error: metaErrorDetail,
  } = useScheduleMeta();

  const {
    data: lessonsData,
    isLoading: lessonsLoading,
    isFetching: lessonsFetching,
    isError: lessonsError,
    error: lessonsErrorDetail,
  } = useLessons(lessonFilters, !metaLoading);

  const { data: allLessonsData } = useAllLessonsForConflicts(formOpen);

  const {
    createMutation,
    updateMutation,
    deleteMutation,
    bulkMutation,
    isSubmitting,
    invalidateSchedule,
  } = useLessonMutations();

  const groups = useMemo(() => meta?.groups ?? [], [meta?.groups]);
  const courses = meta?.courses ?? [];
  const groupCourses = useMemo(() => meta?.groupCourses ?? [], [meta?.groupCourses]);
  const teachers = useMemo(() => meta?.teachers ?? [], [meta?.teachers]);
  const lessons = useMemo(() => lessonsData?.lessons ?? [], [lessonsData?.lessons]);
  const allLessons = allLessonsData?.lessons ?? [];

  const selectedGroupCourse = useMemo(
    () =>
      selectedGroupCourseId === ''
        ? null
        : (groupCourses.find((row) => row.id === selectedGroupCourseId) ?? null),
    [groupCourses, selectedGroupCourseId],
  );

  const filteredLessons = useMemo(
    () =>
      lessons
        .filter((lesson) => {
          if (selectedGroupCourseId === '') {
            return true;
          }

          return (
            lesson.group_course_id === selectedGroupCourseId ||
            (lesson.group_id === selectedGroupCourse?.group_id &&
              lesson.course_id === selectedGroupCourse?.course_id)
          );
        })
        .filter((lesson) => lessonMatchesSearchFilters(lesson, searchFilters))
        .filter((lesson) => (groupFilter === '' ? true : lesson.group_id === groupFilter))
        .filter((lesson) => (teacherFilter === '' ? true : lesson.teacher_id === teacherFilter)),
    [
      lessons,
      searchFilters,
      selectedGroupCourseId,
      selectedGroupCourse,
      groupFilter,
      teacherFilter,
    ],
  );

  const hasAdvancedSearch = hasActiveScheduleSearch(searchFilters);
  const hasPrimaryFilters =
    selectedGroupCourseId !== '' || groupFilter !== '' || teacherFilter !== '';
  const hasAnyFilter = hasPrimaryFilters || hasAdvancedSearch;

  const selectedTeacherName = useMemo(() => {
    if (teacherFilter === '') {
      return null;
    }
    return teachers.find((t) => t.id === teacherFilter)?.name ?? null;
  }, [teacherFilter, teachers]);

  useEffect(() => {
    const state = location.state as { teacherId?: number; groupId?: number } | null;
    if (state?.teacherId != null) {
      setTeacherFilter(state.teacherId);
    }
    if (state?.groupId != null) {
      setGroupFilter(state.groupId);
    }

    const groupParam = searchParams.get('group');
    if (groupParam) {
      const groupId = Number(groupParam);
      if (!Number.isNaN(groupId) && groupId > 0) {
        setGroupFilter(groupId);
      }
    }
  }, [location.state, searchParams]);

  useEffect(() => {
    if (metaError && metaErrorDetail) {
      logError('Schedule', ERROR_MESSAGES.schedule.loadFailed, metaErrorDetail);
      notify(getApiErrorMessage(metaErrorDetail, ERROR_MESSAGES.schedule.loadFailed), 'error');
    }
  }, [metaError, metaErrorDetail]);

  useEffect(() => {
    if (lessonsError && lessonsErrorDetail) {
      logError('Schedule', ERROR_MESSAGES.schedule.loadFailed, lessonsErrorDetail);
      notify(getApiErrorMessage(lessonsErrorDetail, ERROR_MESSAGES.schedule.loadFailed), 'error');
    }
  }, [lessonsError, lessonsErrorDetail]);

  useEffect(() => {
    scheduleLog.debug('calendar state', {
      view,
      range: visibleRange,
      lessons: lessons.length,
      loading: lessonsLoading || metaLoading,
    });
  }, [view, visibleRange, lessons.length, lessonsLoading, metaLoading]);

  const legendItems = useMemo(() => getScheduleLegendItems(), []);

  const groupCourseOptions = useMemo(
    () =>
      groupCourses.map((row) => ({
        value: row.id,
        label: `${row.course?.name ?? t('common.course')} — ${row.group?.name ?? t('common.groupNumber', { id: row.group_id })}`,
      })),
    [groupCourses, t],
  );

  const groupFilterOptions = useMemo(
    () => groups.map((g) => ({ value: g.id, label: g.name })),
    [groups],
  );

  const teacherFilterOptions = useMemo(
    () => teachers.map((t) => ({ value: t.id, label: t.name })),
    [teachers],
  );

  const events: ScheduleCalendarEvent[] = useMemo(() => {
    const base = filteredLessons.map((lesson) => ({
      id: lesson.id,
      title: lessonCalendarTitle(lesson),
      start: new Date(lesson.start_time),
      end: new Date(lesson.end_time),
      resource: lesson,
    }));

    return view === 'month' ? applyMonthViewOverlapGrouping(base) : base;
  }, [filteredLessons, view]);

  const openCreate = (start?: Date) => {
    setCreatePresetGroupCourse(
      resolvePresetGroupCourse(groupCourses, groups, {
        groupCourseId: selectedGroupCourseId,
        groupId: groupFilter,
      }),
    );
    setFormMode('create');
    setEditingLesson(null);
    setSlotStart(start ?? null);
    setFormOpen(true);
  };

  const openEdit = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setFormMode('edit');
    setEditingLesson(lesson);
    setSlotStart(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload: LessonFormSubmitPayload) => {
    try {
      if (formMode === 'create' && payload.repeating && payload.repeat) {
        const created = await bulkMutation.mutateAsync({
          ...(payload.group_course_id ? { group_course_id: payload.group_course_id } : {}),
          group_id: payload.group_id,
          course_id: payload.course_id,
          teacher_id: payload.teacher_id,
          start_time: payload.start_time,
          end_time: payload.end_time,
          cancelled: payload.cancelled,
          repeat: payload.repeat,
        });
        notify(t('Schedule.success.bulkCreated', { count: created.length }), 'success', 3000);
      } else if (formMode === 'create') {
        await createMutation.mutateAsync(payload);
        notify(t('Schedule.success.created'), 'success', 3000);
      } else if (editingLesson) {
        await updateMutation.mutateAsync({ id: editingLesson.id, payload });
        notify(t('Schedule.success.updated'), 'success', 3000);
      }
      setFormOpen(false);
    } catch (e) {
      logError('Schedule', ERROR_MESSAGES.schedule.saveFailed, e);
      notify(getApiErrorMessage(e, ERROR_MESSAGES.schedule.saveFailed), 'error');
    }
  };

  const handleDelete = async (lesson: Lesson) => {
    if (!window.confirm(t('Schedule.confirmDelete'))) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(lesson.id);
      notify(t('Schedule.success.deleted'), 'success', 3000);
      setSelectedLesson(null);
    } catch (e) {
      logError('Schedule', ERROR_MESSAGES.schedule.deleteFailed, e);
      notify(getApiErrorMessage(e, ERROR_MESSAGES.schedule.deleteFailed), 'error');
    }
  };

  const isRefreshing = metaFetching || lessonsFetching;

  const refresh = () => {
    invalidateSchedule();
  };

  const clearAllFilters = () => {
    setSelectedGroupCourseId('');
    setGroupFilter('');
    setTeacherFilter('');
    setSearchFilters(EMPTY_SCHEDULE_SEARCH);
    setAdvancedOpen(false);
    setSelectedLesson(null);
  };

  const handleGroupCourseChange = (value: number | '') => {
    setSelectedGroupCourseId(value);
    setSelectedLesson(null);
  };

  const showCalendarSkeleton = metaLoading || (lessonsLoading && lessonsData == null);

  const CalendarToolbar = useCallback(
    (props: ToolbarProps<ScheduleCalendarEvent>) => (
      <ScheduleCalendarToolbar {...props} onDateChange={setDate} />
    ),
    [],
  );

  const handleShowMore = useCallback((calendarEvents: object[], slotDate: Date) => {
    const list = (calendarEvents as ScheduleCalendarEvent[])
      .map((ev) => ev.resource)
      .filter(Boolean) as Lesson[];
    setShowMore({ date: slotDate, lessons: list });
  }, []);

  const calendarActions = useMemo(
    () => ({
      showOverlappingLessons: (slotDate: Date, lessons: Lesson[]) => {
        setShowMore({ date: slotDate, lessons });
      },
    }),
    [],
  );

  const calendarComponents = useMemo(
    () => ({
      toolbar: CalendarToolbar,
      event: LessonCalendarEvent,
      timeGutterHeader: ScheduleTimeGutterHeader,
      header: ScheduleDayColumnHeader,
    }),
    [CalendarToolbar],
  );

  return (
    <div className='space-y-5 relative overflow-visible'>
      <SchedulePageHeader
        onRefresh={refresh}
        onCreateLesson={canManageSchedule ? () => openCreate() : undefined}
        isRefreshing={isRefreshing || showCalendarSkeleton}
      />

      <section className='overflow-visible rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-sm'>
        <div className='border-b border-[var(--color-border-subtle)] p-4 md:p-5 overflow-visible'>
          <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
            <div className='grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'>
              <Select
                id='schedule-group-course-filter'
                label={`${t('common.course')} · ${t('common.group')}`}
                placeholder={t('common.select')}
                value={selectedGroupCourseId}
                onChange={handleGroupCourseChange}
                options={groupCourseOptions}
                disabled={metaLoading}
                clearable
              />
              <Select
                id='schedule-group-filter'
                label={t('Schedule.filters.group')}
                placeholder={t('Schedule.filters.allGroups')}
                value={groupFilter}
                onChange={setGroupFilter}
                options={groupFilterOptions}
                disabled={metaLoading}
                clearable
              />
              <Select
                id='schedule-teacher-filter'
                label={t('Schedule.filters.teacher')}
                placeholder={t('Schedule.filters.allTeachers')}
                value={teacherFilter}
                onChange={setTeacherFilter}
                options={teacherFilterOptions}
                disabled={metaLoading}
                clearable
              />
            </div>

            <div className='flex flex-wrap items-center gap-2 lg:justify-end'>
              <span className='rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]'>
                {t('Schedule.filters.lessonCount', { count: filteredLessons.length })}
                {filteredLessons.length !== lessons.length
                  ? t('Schedule.filters.loadedFrom', { total: lessons.length })
                  : ''}
              </span>
              {hasAnyFilter ? (
                <button
                  type='button'
                  onClick={clearAllFilters}
                  className='inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]'
                >
                  <X size={14} /> {t('Schedule.filters.clearAll')}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className='px-4 pb-4 md:px-5 md:pb-5'>
          <div className='overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-border-subtle)]'>
            <div
              className={`flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-4 ${
                advancedOpen ? 'border-b border-[var(--color-border)]' : ''
              }`}
            >
              <button
                type='button'
                onClick={() => setAdvancedOpen((v) => !v)}
                aria-expanded={advancedOpen}
                className='cursor-pointer inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors hover:text-blue-600 dark:hover:text-blue-400'
              >
                <ChevronDown
                  size={16}
                  className={`text-[var(--color-text-muted)] transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
                />
                {t('Schedule.filters.advancedSearch')}
                {hasAdvancedSearch ? (
                  <span className='rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300'>
                    {t('Schedule.filters.active')}
                  </span>
                ) : null}
              </button>

              <div className='flex flex-wrap gap-x-4 gap-y-2'>
                <span className='text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
                  {t('Schedule.legendNumberHint')}
                </span>
                {legendItems.map((item) => (
                  <span
                    key={item.status}
                    className='inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'
                  >
                    <span
                      className='flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white'
                      style={{ backgroundColor: item.color }}
                      aria-hidden
                    >
                      1
                    </span>
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <Collapsible open={advancedOpen}>
              <ScheduleSearchFilters embedded filters={searchFilters} onChange={setSearchFilters} />
            </Collapsible>
          </div>
        </div>
      </section>

      <div className='grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_minmax(280px,320px)]'>
        <div className='min-w-0 space-y-4'>
          {showCalendarSkeleton ? (
            <SkeletonLayout variant='schedule-calendar' />
          ) : (
            <div
              className={`schedule-calendar-wrap relative min-h-[640px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 shadow-sm md:p-5${view === 'day' ? ' schedule-calendar-wrap--day' : ''}`}
            >
              {lessonsFetching && lessons.length > 0 ? (
                <div className='absolute right-4 top-4 z-10 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300'>
                  {t('common.updating')}
                </div>
              ) : null}
              <ScheduleCalendarActionsContext.Provider value={calendarActions}>
                <BigCalendar
                  key={language}
                  localizer={scheduleCalendarLocalizer}
                  culture={culture}
                  formats={SCHEDULE_CALENDAR_FORMATS}
                  events={events}
                  views={SCHEDULE_CALENDAR_VIEWS}
                  view={view}
                  onView={setView}
                  date={date}
                  onNavigate={setDate}
                  selectable
                  doShowMoreDrillDown={false}
                  onShowMore={handleShowMore}
                  dayLayoutAlgorithm={scheduleDayLayoutAlgorithm}
                  step={30}
                  timeslots={2}
                  scrollToTime={SCHEDULE_CALENDAR_SCROLL_TO_TIME}
                  style={{ height: 600, minHeight: 560 }}
                  components={calendarComponents}
                  onSelectSlot={
                    canManageSchedule ? (slot: SlotInfo) => openCreate(slot.start) : undefined
                  }
                  onSelectEvent={(ev) => {
                    setSelectedLesson(ev.resource as Lesson);
                  }}
                  eventPropGetter={() => lessonCalendarEventStyle()}
                  messages={calendarMessages}
                />
              </ScheduleCalendarActionsContext.Provider>
            </div>
          )}

          {selectedLesson ? (
            <div className='flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-400/25 dark:bg-blue-500/10 sm:flex-row sm:items-center sm:justify-between'>
              <div className='min-w-0'>
                <div className='flex items-center gap-2 min-w-0'>
                  <LessonNumberBadge lesson={selectedLesson} />
                  <p className='truncate font-semibold text-[var(--color-text-primary)]'>
                    {lessonTitle(selectedLesson)}
                  </p>
                </div>
                {lessonNumberWithPrefix(selectedLesson) ? (
                  <p className='mt-0.5 text-xs font-semibold text-[var(--color-text-secondary)]'>
                    {lessonNumberWithPrefix(selectedLesson)}
                  </p>
                ) : null}
                <p className='mt-0.5 text-xs font-medium tabular-nums text-[var(--color-text-secondary)]'>
                  {formatLessonClockRange(
                    selectedLesson.start_time,
                    selectedLesson.end_time,
                    locale,
                  )}
                </p>
                <p className='mt-0.5 text-xs text-[var(--color-text-secondary)]'>
                  {t('Schedule.selectedLesson.teacher', {
                    name: selectedLesson.teacher?.name ?? t('Schedule.status.byGroup'),
                  })}
                </p>
                <p className='mt-1 text-xs font-medium text-blue-700 dark:text-blue-300'>
                  {lessonStatusLabel(selectedLesson, 'admin')}
                </p>
                <ScheduleCourseColorEditor lesson={selectedLesson} />
              </div>
              <div className='flex shrink-0 flex-wrap gap-2'>
                {canManageSchedule ? (
                  <>
                    <button
                      type='button'
                      onClick={() => openEdit(selectedLesson)}
                      className='inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[var(--color-surface-elevated)] px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-800/60 dark:text-blue-300 dark:hover:bg-blue-950/40'
                    >
                      <Pencil size={14} /> {t('Schedule.selectedLesson.edit')}
                    </button>
                    <button
                      type='button'
                      onClick={() => void handleDelete(selectedLesson)}
                      className='inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[var(--color-surface-elevated)] px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-800/60 dark:text-red-400 dark:hover:bg-red-950/40'
                    >
                      <Trash2 size={14} /> {t('Schedule.selectedLesson.delete')}
                    </button>
                  </>
                ) : null}
                <button
                  type='button'
                  onClick={() => setSelectedLesson(null)}
                  className='inline-flex items-center rounded-lg px-2 py-2 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-secondary)]'
                  aria-label={t('Schedule.selectedLesson.clearSelection')}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <p className='text-center text-xs text-[var(--color-text-muted)]'>
              {t('Schedule.selectedLesson.hint')}
            </p>
          )}
        </div>

        {showWorkloadPanel ? (
          <ScheduleWorkloadPanel
            anchorDate={date}
            teachers={teachers}
            selectedTeacherId={teacherFilter}
            selectedTeacherName={selectedTeacherName}
            onTeacherChange={setTeacherFilter}
          />
        ) : null}
      </div>

      <ShowMoreEventsModal
        open={showMore !== null}
        date={showMore?.date ?? null}
        lessons={showMore?.lessons ?? []}
        onSelect={setSelectedLesson}
        onClose={() => setShowMore(null)}
      />

      <LessonFormModal
        open={formOpen}
        mode={formMode}
        initial={editingLesson}
        slotStart={slotStart}
        groups={groups}
        courses={courses}
        groupCourses={groupCourses}
        presetGroupCourse={createPresetGroupCourse}
        presetTeacherId={teacherFilter === '' ? null : teacherFilter}
        teachers={teachers}
        existingLessons={allLessons}
        submitting={isSubmitting}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}
