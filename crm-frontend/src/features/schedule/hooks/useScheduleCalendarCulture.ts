import { useTranslation } from 'react-i18next';

import {
  resolveScheduleCalendarCulture,
  scheduleCalendarLocale,
} from '@/features/schedule/lib/scheduleCalendarCulture';

export function useScheduleCalendarCulture() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const culture = resolveScheduleCalendarCulture(language);
  const locale = scheduleCalendarLocale(culture);

  return { culture, locale, language };
}
