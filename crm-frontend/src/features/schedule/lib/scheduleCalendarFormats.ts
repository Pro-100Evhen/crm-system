import type { DateLocalizer, Formats } from 'react-big-calendar';

function formatTimeRange(
  start: Date,
  end: Date,
  culture: string | undefined,
  localizer: DateLocalizer | undefined,
): string {
  if (!localizer) {
    return '';
  }
  return `${localizer.format(start, 'HH:mm', culture)} – ${localizer.format(end, 'HH:mm', culture)}`;
}

export const SCHEDULE_CALENDAR_FORMATS: Formats = {
  timeGutterFormat: 'HH:mm',
  weekdayFormat: 'EEEEEE',
  dayFormat: 'd EEE',
  monthHeaderFormat: 'LLLL yyyy',
  dayHeaderFormat: 'EEEE',
  agendaDateFormat: 'd MMMM yyyy, EEEE',
  agendaTimeFormat: 'HH:mm',
  agendaTimeRangeFormat: ({ start, end }, culture, localizer) =>
    formatTimeRange(start, end, culture, localizer),
  eventTimeRangeFormat: ({ start, end }, culture, localizer) =>
    formatTimeRange(start, end, culture, localizer),
  selectRangeFormat: ({ start, end }, culture, localizer) => {
    if (!localizer) {
      return '';
    }
    return `${localizer.format(start, 'd MMM', culture)} – ${localizer.format(end, 'd MMM yyyy', culture)}`;
  },
};
