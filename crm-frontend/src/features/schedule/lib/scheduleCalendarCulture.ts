import { enUS, uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';

export const SCHEDULE_CALENDAR_LOCALES: Record<string, Locale> = {
  uk,
  en: enUS,
};

export const SCHEDULE_DEFAULT_CALENDAR_CULTURE = 'uk';

export function resolveScheduleCalendarCulture(language: string | undefined): string {
  if (!language) {
    return SCHEDULE_DEFAULT_CALENDAR_CULTURE;
  }
  const base = language.split('-')[0].toLowerCase();
  return base === 'en' && SCHEDULE_CALENDAR_LOCALES.en ? 'en' : SCHEDULE_DEFAULT_CALENDAR_CULTURE;
}

export function scheduleCalendarLocale(culture: string | undefined): Locale {
  if (culture && SCHEDULE_CALENDAR_LOCALES[culture]) {
    return SCHEDULE_CALENDAR_LOCALES[culture];
  }
  return SCHEDULE_CALENDAR_LOCALES[SCHEDULE_DEFAULT_CALENDAR_CULTURE];
}
