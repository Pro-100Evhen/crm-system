import type { View } from 'react-big-calendar';

export const SCHEDULE_CALENDAR_VIEWS: View[] = ['month', 'week', 'day', 'agenda'];
export const SCHEDULE_DEFAULT_VIEW: View = 'week';

export const SCHEDULE_LESSONS_PER_PAGE = 500;
export const SCHEDULE_CALENDAR_STEP_MINUTES = 30;
export const SCHEDULE_CALENDAR_TIMESLOTS = 2;
export const SCHEDULE_CALENDAR_HEIGHT_PX = 600;
export const SCHEDULE_CALENDAR_MIN_HEIGHT_PX = 560;
export const SCHEDULE_CALENDAR_WRAP_MIN_HEIGHT_PX = 640;
export const SCHEDULE_CALENDAR_SCROLL_TO_TIME = new Date(1970, 0, 1, 8, 0, 0);

export const SCHEDULE_MONTH_PICKER_MONTHS_PAST = 24;
export const SCHEDULE_MONTH_PICKER_MONTHS_FUTURE = 12;

export const SCHEDULE_WEEK_STARTS_ON = 1 as const;

export const SCHEDULE_NOTIFY_SUCCESS_MS = 3000;
export const SCHEDULE_WORKLOAD_LIST_HEIGHT_PX = 220;
export const SCHEDULE_WORKLOAD_PERIODS = ['week', 'month'] as const;

export const SCHEDULE_DATE_INPUT_CLASS =
  'min-w-[11rem] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-blue-300 dark:hover:border-blue-400/40 focus:border-blue-300 dark:focus:border-blue-400/50 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-400/20';

export const SCHEDULE_SELECT_TRIGGER = {
  monthNav: 'min-w-[10rem] font-semibold',
  weekNav: 'min-w-[11rem] max-w-[14rem] font-semibold',
} as const;

export const SCHEDULE_TOOLBAR_BTN =
  'inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]';

export const SCHEDULE_TOOLBAR_ICON_BTN =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]';

export const SCHEDULE_TOOLBAR_GROUP =
  'inline-flex shrink-0 items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-0.5 shadow-sm';

export const SCHEDULE_VIEW_I18N_KEYS: Partial<Record<View, string>> = {
  month: 'Schedule.views.month',
  week: 'Schedule.views.week',
  day: 'Schedule.views.day',
  agenda: 'Schedule.views.agenda',
  work_week: 'Schedule.views.workWeek',
};
