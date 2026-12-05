import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar as BigCalendar, type ToolbarProps, type View } from 'react-big-calendar';
import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { SkeletonLayout } from '@/components/ui/Skeleton';
import { getApiErrorMessage } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import {
  SCHEDULE_CALENDAR_SCROLL_TO_TIME,
  SCHEDULE_CALENDAR_VIEWS,
  SCHEDULE_LESSONS_PER_PAGE,
} from '@/features/schedule/config/scheduleConstants';
import { ScheduleCalendarActionsContext } from '@/features/schedule/context/ScheduleCalendarActionsContext';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import { SCHEDULE_CALENDAR_FORMATS } from '@/features/schedule/lib/scheduleCalendarFormats';
import { scheduleCalendarLocalizer } from '@/features/schedule/lib/scheduleCalendarLocalizer';
import { buildScheduleCalendarMessages } from '@/features/schedule/lib/scheduleCalendarMessages';
import { scheduleDayLayoutAlgorithm } from '@/features/schedule/lib/scheduleDayLayoutAlgorithm';
import { applyMonthViewOverlapGrouping } from '@/features/schedule/lib/scheduleMonthOverlapGrouping';
import LessonCalendarEvent from '@/features/schedule/components/LessonCalendarEvent';
import LessonNumberBadge from '@/features/schedule/components/LessonNumberBadge';
import ScheduleCalendarToolbar from '@/features/schedule/components/ScheduleCalendarToolbar';
import ScheduleDayColumnHeader from '@/features/schedule/components/ScheduleDayColumnHeader';
import ScheduleTimeGutterHeader from '@/features/schedule/components/ScheduleTimeGutterHeader';
import ShowMoreEventsModal from '@/features/schedule/components/ShowMoreEventsModal';
import { useLessons } from '@/hooks/queries/useLessons';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import type { Lesson } from '@/types/schedule';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';
import {
  calendarVisibleRange,
  lessonCalendarEventStyle,
  type ScheduleCalendarEvent,
} from '@/utils/scheduleCalendar';
import {
  formatLessonClockRange,
  getScheduleLegendItems,
  lessonCalendarTitle,
  lessonNumberWithPrefix,
  lessonStatusLabel,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import { getModalRoot } from '@/utils/modalRoot';
import { notify } from '@/utils/notify';

interface StudentGroupScheduleModalProps {
  open: boolean;
  groupId: number;
  groupName: string;
  onClose: () => void;
}

export default function StudentGroupScheduleModal({
  open,
  groupId,
  groupName,
  onClose,
}: StudentGroupScheduleModalProps) {
  const { t } = useTranslation();
  const { culture, language, locale } = useScheduleCalendarCulture();
  const calendarMessages = useMemo(() => buildScheduleCalendarMessages(t), [t]);
  const legendItems = useMemo(() => getScheduleLegendItems(), []);

  const [view, setView] = useState<View>('week');
  const [date, setDate] = useState(() => new Date());
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [showMore, setShowMore] = useState<{
    date: Date;
    lessons: Lesson[];
  } | null>(null);

  useModalBodyScrollbarCompensation(open);

  const visibleRange = useMemo(() => calendarVisibleRange(view, date), [view, date]);

  const {
    data: lessonsData,
    isLoading,
    isFetching,
    isError,
    error,
  } = useLessons(
    {
      per_page: SCHEDULE_LESSONS_PER_PAGE,
      from: visibleRange.from,
      to: visibleRange.to,
      group_id: groupId,
    },
    open,
  );

  const lessons = useMemo(() => lessonsData?.lessons ?? [], [lessonsData?.lessons]);

  useEffect(() => {
    if (!open) {
      setSelectedLesson(null);
      setShowMore(null);
    }
  }, [open]);

  useEffect(() => {
    if (!isError || !error) {
      return;
    }

    notify(getApiErrorMessage(error, ERROR_MESSAGES.schedule.loadFailed), 'error');
  }, [error, isError]);

  const events: ScheduleCalendarEvent[] = useMemo(() => {
    const base = lessons.map((lesson) => ({
      id: lesson.id,
      title: lessonCalendarTitle(lesson),
      start: new Date(lesson.start_time),
      end: new Date(lesson.end_time),
      resource: lesson,
    }));

    return view === 'month' ? applyMonthViewOverlapGrouping(base) : base;
  }, [lessons, view]);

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
      showOverlappingLessons: (slotDate: Date, overlappingLessons: Lesson[]) => {
        setShowMore({ date: slotDate, lessons: overlappingLessons });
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

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} flex max-h-[94vh] w-full max-w-6xl flex-col shadow-xl`}
        role='dialog'
        aria-modal='true'
        aria-labelledby='student-group-schedule-title'
      >
        <div className={`${modalHeader} shrink-0`}>
          <div className='min-w-0'>
            <h3 id='student-group-schedule-title' className={`truncate font-bold ${textPrimary}`}>
              {t('Home.studentDashboard.groupScheduleTitle')}
            </h3>
            <p className={`mt-0.5 truncate text-xs ${muted}`}>
              {t('Home.studentDashboard.groupScheduleSubtitle', { group: groupName })}
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-xl p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)]'
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </div>

        <div className='schedule-modal-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <span className='rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]'>
              {t('Schedule.filters.lessonCount', { count: lessons.length })}
            </span>
            <div className='flex flex-wrap gap-x-4 gap-y-2'>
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

          {isLoading ? (
            <SkeletonLayout variant='schedule-calendar' />
          ) : (
            <div
              className={`schedule-calendar-wrap relative min-h-[560px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3 shadow-sm sm:p-4${view === 'day' ? ' schedule-calendar-wrap--day' : ''}`}
            >
              {isFetching && lessons.length > 0 ? (
                <div className='absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300'>
                  <Loader2 size={12} className='animate-spin' />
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
                  selectable={false}
                  doShowMoreDrillDown={false}
                  onShowMore={handleShowMore}
                  dayLayoutAlgorithm={scheduleDayLayoutAlgorithm}
                  step={30}
                  timeslots={2}
                  scrollToTime={SCHEDULE_CALENDAR_SCROLL_TO_TIME}
                  style={{ height: 560, minHeight: 520 }}
                  components={calendarComponents}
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
            <div className='rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-400/25 dark:bg-blue-500/10'>
              <div className='flex items-start justify-between gap-3'>
                <div className='min-w-0'>
                  <div className='flex min-w-0 items-center gap-2'>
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
                </div>
                <button
                  type='button'
                  onClick={() => setSelectedLesson(null)}
                  className='rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-secondary)]'
                  aria-label={t('Schedule.selectedLesson.clearSelection')}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <p className='text-center text-xs text-[var(--color-text-muted)]'>
              {t('Home.studentDashboard.groupScheduleHint')}
            </p>
          )}
        </div>
      </div>

      <ShowMoreEventsModal
        open={showMore !== null}
        date={showMore?.date ?? null}
        lessons={showMore?.lessons ?? []}
        onSelect={setSelectedLesson}
        onClose={() => setShowMore(null)}
      />
    </div>,
    getModalRoot(),
  );
}
