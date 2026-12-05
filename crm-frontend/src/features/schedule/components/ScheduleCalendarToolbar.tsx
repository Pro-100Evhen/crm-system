import { useMemo } from 'react';
import { parseISO } from 'date-fns';
import type { ToolbarProps, View } from 'react-big-calendar';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import {
  SCHEDULE_CALENDAR_VIEWS,
  SCHEDULE_DATE_INPUT_CLASS,
  SCHEDULE_SELECT_TRIGGER,
  SCHEDULE_TOOLBAR_BTN,
  SCHEDULE_TOOLBAR_GROUP,
  SCHEDULE_TOOLBAR_ICON_BTN,
  SCHEDULE_VIEW_I18N_KEYS,
} from '@/features/schedule/config/scheduleConstants';
import { toolbarShell } from '@/styles/theme';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import {
  buildMonthPickerOptions,
  formatScheduleDateInputValue,
  monthKeyFromDate,
  shiftScheduleDateByView,
  weekStartKeyFromDate,
} from '@/features/schedule/lib/scheduleDateNavigation';
import { buildWeekPickerOptions, type ScheduleCalendarEvent } from '@/utils/scheduleCalendar';

type ScheduleCalendarToolbarProps = ToolbarProps<ScheduleCalendarEvent, object> & {
  onDateChange: (date: Date) => void;
};

export default function ScheduleCalendarToolbar({
  onNavigate,
  onView,
  view,
  views,
  date,
  onDateChange,
}: ScheduleCalendarToolbarProps) {
  const { t } = useTranslation();
  const { culture, locale } = useScheduleCalendarCulture();

  const monthOptions = useMemo(
    () => buildMonthPickerOptions(undefined, undefined, undefined, culture),
    [culture],
  );
  const weekOptions = useMemo(() => buildWeekPickerOptions(date, locale), [date, locale]);

  const viewButtons = (views as View[] | undefined) ?? SCHEDULE_CALENDAR_VIEWS;

  const viewLabel = (calendarView: View) => {
    const key = SCHEDULE_VIEW_I18N_KEYS[calendarView];
    return key ? t(key) : calendarView;
  };

  const goPrev = () => onDateChange(shiftScheduleDateByView(date, view, -1));
  const goNext = () => onDateChange(shiftScheduleDateByView(date, view, 1));

  const periodPicker = (() => {
    if (view === 'month') {
      return (
        <Select
          id='schedule-month-nav'
          value={monthKeyFromDate(date)}
          clearable={false}
          fullWidth={false}
          onChange={(value) => {
            if (value !== '') {
              onDateChange(parseISO(`${value}-01`));
            }
          }}
          options={monthOptions}
          triggerClassName={SCHEDULE_SELECT_TRIGGER.monthNav}
          className='w-auto'
        />
      );
    }

    if (view === 'week') {
      return (
        <Select
          id='schedule-week-nav'
          value={weekStartKeyFromDate(date)}
          clearable={false}
          fullWidth={false}
          onChange={(value) => {
            if (value !== '') {
              onDateChange(parseISO(String(value)));
            }
          }}
          options={weekOptions}
          triggerClassName={SCHEDULE_SELECT_TRIGGER.weekNav}
          className='w-auto'
        />
      );
    }

    if (view === 'day' || view === 'agenda') {
      return (
        <input
          id='schedule-day-nav'
          type='date'
          value={formatScheduleDateInputValue(date)}
          aria-label={t('Schedule.views.day')}
          onChange={(event) => {
            if (event.target.value) {
              onDateChange(parseISO(event.target.value));
            }
          }}
          className={SCHEDULE_DATE_INPUT_CLASS}
        />
      );
    }

    return null;
  })();

  return (
    <div className={`schedule-calendar-toolbar mb-4 ${toolbarShell} p-2 sm:p-2.5`}>
      <div className='flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between'>
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          <div
            className={`${SCHEDULE_TOOLBAR_GROUP}`}
            role='group'
            aria-label={t('Schedule.calendar.periodNav')}
          >
            <button
              type='button'
              onClick={goPrev}
              className={SCHEDULE_TOOLBAR_ICON_BTN}
              aria-label={t('Schedule.calendar.previousPeriod')}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type='button'
              onClick={goNext}
              className={SCHEDULE_TOOLBAR_ICON_BTN}
              aria-label={t('Schedule.calendar.nextPeriod')}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className='min-w-0 shrink'>{periodPicker}</div>

          <button
            type='button'
            onClick={() => onNavigate('TODAY')}
            className={SCHEDULE_TOOLBAR_BTN}
          >
            {t('Schedule.calendar.today')}
          </button>
        </div>

        <div
          className={`inline-flex w-full flex-wrap gap-0.5 ${SCHEDULE_TOOLBAR_GROUP} sm:w-auto`}
          role='tablist'
          aria-label={t('Schedule.calendar.viewSwitcher')}
        >
          {viewButtons.map((calendarView) => {
            const active = view === calendarView;
            return (
              <button
                key={calendarView}
                type='button'
                role='tab'
                aria-selected={active}
                onClick={() => onView(calendarView)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {viewLabel(calendarView)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { dateFromMonthKey, monthKeyFromDate } from '@/features/schedule/lib/scheduleDateNavigation';
