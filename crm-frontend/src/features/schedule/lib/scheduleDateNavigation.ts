import {
  addDays,
  addMonths,
  addWeeks,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import type { View } from 'react-big-calendar';
import type { SelectOption } from '@/components/ui/Select';
import {
  SCHEDULE_MONTH_PICKER_MONTHS_FUTURE,
  SCHEDULE_MONTH_PICKER_MONTHS_PAST,
  SCHEDULE_WEEK_STARTS_ON,
} from '@/features/schedule/config/scheduleConstants';
import { scheduleCalendarLocale } from '@/features/schedule/lib/scheduleCalendarCulture';

export function buildMonthPickerOptions(
  anchor: Date = startOfMonth(new Date()),
  monthsPast = SCHEDULE_MONTH_PICKER_MONTHS_PAST,
  monthsFuture = SCHEDULE_MONTH_PICKER_MONTHS_FUTURE,
  culture?: string,
): SelectOption<string>[] {
  const locale = scheduleCalendarLocale(culture);
  const options: SelectOption<string>[] = [];

  for (let offset = -monthsPast; offset <= monthsFuture; offset += 1) {
    const date = addMonths(anchor, offset);
    options.push({
      value: format(date, 'yyyy-MM'),
      label: format(date, 'LLLL yyyy', { locale }),
    });
  }

  return options;
}

export function shiftScheduleDateByView(date: Date, view: View, direction: -1 | 1): Date {
  if (view === 'month') {
    return direction === -1 ? subMonths(date, 1) : addMonths(date, 1);
  }
  if (view === 'week') {
    return direction === -1 ? subWeeks(date, 1) : addWeeks(date, 1);
  }
  if (view === 'day' || view === 'agenda') {
    return direction === -1 ? subDays(date, 1) : addDays(date, 1);
  }
  return direction === -1 ? subMonths(date, 1) : addMonths(date, 1);
}

export function monthKeyFromDate(date: Date): string {
  return format(date, 'yyyy-MM');
}

export function dateFromMonthKey(key: string): Date {
  return parseISO(`${key}-01`);
}

export function formatScheduleDateInputValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function weekStartKeyFromDate(date: Date): string {
  return format(startOfWeek(date, { weekStartsOn: SCHEDULE_WEEK_STARTS_ON }), 'yyyy-MM-dd');
}
