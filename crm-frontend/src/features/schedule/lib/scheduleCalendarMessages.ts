import type { TFunction } from 'i18next';

export function buildScheduleCalendarMessages(t: TFunction) {
  return {
    today: t('Schedule.calendar.today'),
    previous: t('Schedule.calendar.previous'),
    next: t('Schedule.calendar.next'),
    month: t('Schedule.views.month'),
    week: t('Schedule.views.week'),
    day: t('Schedule.views.day'),
    agenda: t('Schedule.views.agenda'),
    noEventsInRange: t('Schedule.calendar.noEventsInRange'),
    showMore: (total: number) => t('Schedule.calendar.showMore', { count: total }),
  };
}
