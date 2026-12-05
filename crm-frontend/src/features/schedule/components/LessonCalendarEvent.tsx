import type { MouseEvent } from 'react';
import type { EventProps } from 'react-big-calendar';
import { useTranslation } from 'react-i18next';
import type { Lesson } from '@/types/schedule';
import { useScheduleCalendarActions } from '@/features/schedule/context/ScheduleCalendarActionsContext';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import { getLessonCalendarChipStyle, type ScheduleCalendarEvent } from '@/utils/scheduleCalendar';
import {
  formatLessonClockRange,
  lessonCalendarShortTitle,
  lessonCalendarTooltip,
  lessonTeacherName,
} from '@/utils/scheduleDisplay';
import LessonNumberBadge from './LessonNumberBadge';

export default function LessonCalendarEvent({ event }: EventProps<ScheduleCalendarEvent>) {
  const { t } = useTranslation();
  const { locale } = useScheduleCalendarCulture();
  const { showOverlappingLessons } = useScheduleCalendarActions();
  const calendarEvent = event as ScheduleCalendarEvent;
  const lesson = calendarEvent.resource;
  const overlapHidden = calendarEvent.overlapHidden ?? [];

  if (!lesson) {
    return <span className='truncate'>{event.title}</span>;
  }

  const tooltip = lessonCalendarTooltip(lesson);
  const title = lesson.course?.name ?? lessonCalendarShortTitle(lesson);
  const timeRange = formatLessonClockRange(lesson.start_time, lesson.end_time, locale);
  const chipStyle = getLessonCalendarChipStyle(lesson);

  const openOverlapping = (clickEvent: MouseEvent) => {
    clickEvent.stopPropagation();
    const lessons: Lesson[] = [
      lesson,
      ...overlapHidden.map((hidden) => hidden.resource).filter(Boolean),
    ];
    showOverlappingLessons(calendarEvent.start, lessons);
  };

  return (
    <div className='lesson-calendar-event' title={tooltip}>
      <div className='lesson-calendar-event__chip' style={chipStyle}>
        <div className='lesson-calendar-event__header'>
          <span className='lesson-calendar-event__time'>{timeRange}</span>
          <LessonNumberBadge lesson={lesson} size='sm' className='lesson-calendar-event__number' />
        </div>
        <span className='lesson-calendar-event__title'>{title}</span>
        <span className='lesson-calendar-event__teacher'>{lessonTeacherName(lesson)}</span>
      </div>
      {overlapHidden.length > 0 ? (
        <button
          type='button'
          onClick={openOverlapping}
          className='lesson-calendar-event__show-more'
        >
          {t('Schedule.calendar.showMore', { count: overlapHidden.length })}
        </button>
      ) : null}
    </div>
  );
}
