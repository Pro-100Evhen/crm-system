import { dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import type { Locale } from 'date-fns';

import { SCHEDULE_WEEK_STARTS_ON } from '@/features/schedule/config/scheduleConstants';
import {
  SCHEDULE_CALENDAR_LOCALES,
  scheduleCalendarLocale,
} from '@/features/schedule/lib/scheduleCalendarCulture';

type LocalizerLocaleArg = string | { locale?: Locale } | undefined;

function resolveLocalizerLocale(cultureOrOptions: LocalizerLocaleArg): Locale {
  if (cultureOrOptions && typeof cultureOrOptions === 'object' && cultureOrOptions.locale) {
    return cultureOrOptions.locale;
  }
  if (typeof cultureOrOptions === 'string') {
    return scheduleCalendarLocale(cultureOrOptions);
  }
  return scheduleCalendarLocale(undefined);
}

export const scheduleCalendarLocalizer = dateFnsLocalizer({
  format: (date: Date, formatString: string, cultureOrOptions?: LocalizerLocaleArg) =>
    format(date, formatString, { locale: resolveLocalizerLocale(cultureOrOptions) }),
  parse: (dateString: string, formatString: string, cultureOrOptions?: LocalizerLocaleArg) =>
    parse(dateString, formatString, new Date(), {
      locale: resolveLocalizerLocale(cultureOrOptions),
    }),
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: SCHEDULE_WEEK_STARTS_ON }),
  getDay,
  locales: SCHEDULE_CALENDAR_LOCALES,
});

export { SCHEDULE_DEFAULT_CALENDAR_CULTURE } from '@/features/schedule/lib/scheduleCalendarCulture';
