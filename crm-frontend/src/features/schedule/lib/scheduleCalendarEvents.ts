import type { Lesson } from '@/types/schedule';
import { lessonCalendarTitle } from '@/utils/scheduleDisplay';
import type { ScheduleCalendarEvent } from '@/utils/scheduleCalendar';

export function lessonsToCalendarEvents(lessons: Lesson[]): ScheduleCalendarEvent[] {
  return lessons.map((lesson) => ({
    id: lesson.id,
    title: lessonCalendarTitle(lesson),
    start: new Date(lesson.start_time),
    end: new Date(lesson.end_time),
    resource: lesson,
  }));
}
