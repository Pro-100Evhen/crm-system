import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import Select from '@/components/ui/Select';
import { SCHEDULE_SEARCH_FILTER_FIELDS } from '@/features/schedule/config/scheduleSearchFiltersConfig';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import { buildMonthPickerOptions } from '@/features/schedule/lib/scheduleDateNavigation';
import {
  buildDayOfMonthOptions,
  buildHourOptions,
  buildWeekdayOptions,
  EMPTY_SCHEDULE_SEARCH,
  hasActiveScheduleSearch,
  type ScheduleLessonSearchFilters,
} from '@/utils/scheduleLessonFilters';

interface ScheduleSearchFiltersProps {
  filters: ScheduleLessonSearchFilters;
  onChange: (filters: ScheduleLessonSearchFilters) => void;
  embedded?: boolean;
}

const SEARCH_OPTIONS_BUILDERS = {
  month: (culture: string) => buildMonthPickerOptions(undefined, undefined, undefined, culture),
  dayOfMonth: () => buildDayOfMonthOptions(),
  weekday: (culture: string) => buildWeekdayOptions(culture),
  hour: () => buildHourOptions(),
} as const;

export default function ScheduleSearchFilters({
  filters,
  onChange,
  embedded = false,
}: ScheduleSearchFiltersProps) {
  const { t } = useTranslation();
  const { culture } = useScheduleCalendarCulture();

  const optionsBySource = useMemo(
    () => ({
      month: SEARCH_OPTIONS_BUILDERS.month(culture),
      dayOfMonth: SEARCH_OPTIONS_BUILDERS.dayOfMonth(),
      weekday: SEARCH_OPTIONS_BUILDERS.weekday(culture),
      hour: SEARCH_OPTIONS_BUILDERS.hour(),
    }),
    [culture],
  );

  const patch = (partial: Partial<ScheduleLessonSearchFilters>) => {
    onChange({ ...filters, ...partial });
  };

  const active = hasActiveScheduleSearch(filters);

  const handleFieldChange = (
    field: keyof ScheduleLessonSearchFilters,
    value: string | number | '',
  ) => {
    if (field === 'month') {
      patch({ month: value === '' ? '' : String(value) });
      return;
    }
    patch({
      [field]: value === '' ? '' : (value as number),
    } as Partial<ScheduleLessonSearchFilters>);
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-4 px-4 pb-4 pt-2'
          : 'space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 md:p-5'
      }
    >
      {!embedded ? (
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p className='text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-muted)]'>
            {t('Schedule.search.title')}
          </p>
          {active ? (
            <button
              type='button'
              onClick={() => onChange(EMPTY_SCHEDULE_SEARCH)}
              className='inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]'
            >
              <X size={12} />
              {t('Schedule.search.reset')}
            </button>
          ) : null}
        </div>
      ) : null}

      <p className={`text-xs text-[var(--color-text-muted)] ${embedded ? '' : '-mt-2'}`}>
        {t('Schedule.search.hint')}
      </p>

      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 overflow-visible'>
        {SCHEDULE_SEARCH_FILTER_FIELDS.map((fieldDef) => (
          <Select
            key={fieldDef.id}
            id={fieldDef.id}
            label={t(fieldDef.labelKey)}
            placeholder={t(fieldDef.placeholderKey)}
            value={filters[fieldDef.field]}
            onChange={(value) => handleFieldChange(fieldDef.field, value)}
            options={optionsBySource[fieldDef.optionsSource]}
          />
        ))}
      </div>

      {embedded && active ? (
        <button
          type='button'
          onClick={() => onChange(EMPTY_SCHEDULE_SEARCH)}
          className='inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] transition-colors hover:text-blue-700 dark:hover:text-blue-300'
        >
          <X size={14} />
          {t('Schedule.search.resetAdvanced')}
        </button>
      ) : null}
    </div>
  );
}
